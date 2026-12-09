// Item photos uploaded by owners live in this public Storage bucket, under
// "<user id>/<file>"
export const PICTURE_BUCKET = 'item-pictures'

const publicPrefix = (supabaseUrl: string) =>
  `${supabaseUrl.replace(/\/$/, '')}/storage/v1/object/public/${PICTURE_BUCKET}/`

// The bucket path of an uploaded photo, or undefined for any other picture
export const storedPicturePath = (supabaseUrl: string, url?: string | null) => {
  const prefix = publicPrefix(supabaseUrl)
  return url?.startsWith(prefix)
    ? decodeURIComponent(url.slice(prefix.length).split('?')[0] ?? '')
    : undefined
}
