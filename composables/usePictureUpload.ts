const MAX_SIDE = 1200
const QUALITY = 0.85
// Raw files bigger than this are refused before any work
const MAX_SOURCE_BYTES = 25 * 1024 * 1024

const canvasToBlob = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, QUALITY))

// Shrink to MAX_SIDE and re-encode as WebP (JPEG where WebP encoding is
// missing), which also strips EXIF data such as location
const compress = async (file: File) => {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: 'from-image',
  })
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('canvas')
  }
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const webp = await canvasToBlob(canvas, 'image/webp')
  if (webp?.type === 'image/webp') {
    return { blob: webp, ext: 'webp' }
  }
  const jpeg = await canvasToBlob(canvas, 'image/jpeg')
  if (!jpeg) {
    throw new Error('encode')
  }
  return { blob: jpeg, ext: 'jpg' }
}

export function usePictureUpload() {
  const supabaseUrl = useRuntimeConfig().public.supabase.url as string
  const { user } = useUser()
  const uploading = ref(false)

  const upload = async (file: File) => {
    if (!user.value?.id) {
      throw new Error('auth')
    }
    if (!file.type.startsWith('image/') || file.size > MAX_SOURCE_BYTES) {
      throw new Error('file')
    }
    uploading.value = true
    try {
      const { blob, ext } = await compress(file)
      const path = `${user.value.id}/${crypto.randomUUID()}.${ext}`
      const supabase = await loadSupabase()
      const { error } = await supabase.storage
        .from(PICTURE_BUCKET)
        .upload(path, blob, {
          contentType: blob.type,
          cacheControl: '31536000',
        })
      if (error) {
        throw error
      }
      return supabase.storage.from(PICTURE_BUCKET).getPublicUrl(path).data
        .publicUrl
    } finally {
      uploading.value = false
    }
  }

  // Delete photos uploaded to our bucket; other URLs are ignored
  const remove = async (urls: (string | null | undefined)[]) => {
    const paths = urls
      .map((url) => storedPicturePath(supabaseUrl, url))
      .filter((path): path is string => Boolean(path))
    if (paths.length) {
      const supabase = await loadSupabase()
      await supabase.storage.from(PICTURE_BUCKET).remove(paths)
    }
  }

  return { uploading, upload, remove }
}
