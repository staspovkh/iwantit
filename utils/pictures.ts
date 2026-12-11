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

// Wish photos we made ourselves (server/utils/itemPicture.ts): a WebP of at
// most 800×800 in Cloudflare R2, served from this domain with a year's cache.
// The item keeps the source as its second picture: [ours, source]
export const OWN_PICTURE_ORIGIN = 'https://img.iwantit.com.ua'

export const isOwnPicture = (url?: string | null) =>
  Boolean(url?.startsWith(`${OWN_PICTURE_ORIGIN}/`))

// The source the user gave (shop photo or upload): what the form edits
export const pictureSource = (picture?: Array<string | null> | null) =>
  (isOwnPicture(picture?.[0]) ? picture?.[1] : picture?.[0]) ?? undefined
