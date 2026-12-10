// Whether a picture has a transparent background (a cut-out product). Asked
// once per URL from /api/picture/alpha and kept for the session; until the
// answer comes the picture counts as an ordinary photo.
export const usePictureAlpha = (src: () => string | null | undefined) => {
  const known = useState<Record<string, boolean>>('picture-alpha', () => ({}))
  const pending = new Set<string>()

  const check = async (url?: string | null) => {
    if (!url || url in known.value || pending.has(url) || import.meta.server) {
      return
    }
    pending.add(url)
    try {
      const { alpha } = await $fetch<{ alpha: boolean }>('/api/picture/alpha', {
        query: { url },
      })
      known.value = { ...known.value, [url]: alpha }
    } catch {
      known.value = { ...known.value, [url]: false }
    } finally {
      pending.delete(url)
    }
  }

  onMounted(() => {
    watch(src, check, { immediate: true })
  })

  return computed(() => {
    const url = src()
    return Boolean(url && known.value[url])
  })
}
