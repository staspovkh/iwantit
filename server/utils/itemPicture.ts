import type { H3Event } from 'h3'
import { AwsClient } from 'aws4fetch'
import { isOwnPicture, OWN_PICTURE_ORIGIN } from '~/utils/pictures'

// A wish's photo is kept as our own file: the shop's (or uploaded) photo is
// fetched once through Cloudflare Image Transformations, fitted into
// 800×800, the background cut away if the owner asked for it, and saved as
// WebP in R2, served from img.iwantit.com.ua with a year's cache. The same
// source and mode always give the same file, so saving again costs nothing.
// Anything failing leaves the source address as it is.

const SIZE = 800
const TIMEOUT_MS = 15_000
const SITE = 'https://iwantit.com.ua'

const sha256 = async (text: string) => {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(text),
  )
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

const r2Client = (event: H3Event) => {
  const { r2AccountId, r2AccessKeyId, r2SecretAccessKey, r2Bucket } =
    useRuntimeConfig(event)
  if (!r2AccountId || !r2AccessKeyId || !r2SecretAccessKey) {
    return undefined
  }
  const client = new AwsClient({
    accessKeyId: r2AccessKeyId,
    secretAccessKey: r2SecretAccessKey,
    service: 's3',
    region: 'auto',
  })
  const base = `https://${r2AccountId}.r2.cloudflarestorage.com/${r2Bucket}`
  return {
    exists: async (key: string) =>
      (await client.fetch(`${base}/${key}`, { method: 'HEAD' })).ok,
    put: async (key: string, body: ArrayBuffer) => {
      const response = await client.fetch(`${base}/${key}`, {
        method: 'PUT',
        body,
        headers: {
          'Content-Type': 'image/webp',
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      })
      if (!response.ok) {
        throw new Error(`R2 upload failed: ${response.status}`)
      }
    },
  }
}

// The transformed photo, or undefined. On Workers the transformation is
// asked for directly (cf.image); elsewhere, and if that fails, through the
// zone's /cdn-cgi/image/ address
const transform = async (
  event: H3Event,
  source: string,
  cutOut: boolean,
): Promise<ArrayBuffer | undefined> => {
  const isImage = (response: Response) =>
    response.ok &&
    (response.headers.get('content-type') ?? '').startsWith('image/webp')

  if (event.context.cloudflare) {
    try {
      const response = await fetch(source, {
        headers: { Accept: 'image/webp' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cf: {
          image: {
            width: SIZE,
            height: SIZE,
            fit: 'contain',
            format: 'webp',
            quality: 85,
            ...(cutOut ? { segment: 'foreground' } : {}),
          },
        },
      } as RequestInit)
      if (isImage(response)) {
        return await response.arrayBuffer()
      }
    } catch {
      // Try the URL form below
    }
  }

  const options = [
    `w=${SIZE}`,
    `h=${SIZE}`,
    'fit=contain',
    'f=webp',
    'q=85',
    ...(cutOut ? ['segment=foreground'] : []),
  ].join(',')
  const response = await fetch(`${SITE}/cdn-cgi/image/${options}/${source}`, {
    headers: { Accept: 'image/webp' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  return isImage(response) ? await response.arrayBuffer() : undefined
}

// The item's picture list to save: [ours, source] when our copy could be
// made, otherwise [source]
export const prepareItemPicture = async (
  event: H3Event,
  picture: unknown,
  removeBackground?: boolean | null,
) => {
  if (!Array.isArray(picture)) {
    return picture
  }
  const source = isOwnPicture(picture[0]) ? picture[1] : picture[0]
  if (typeof source !== 'string' || !/^https?:\/\//i.test(source)) {
    return picture
  }
  const sourceList = [source]
  const r2 = r2Client(event)
  if (!r2) {
    return sourceList
  }
  try {
    const cutOut = Boolean(removeBackground)
    const key = `items/${(await sha256(`${cutOut ? 'cut' : 'photo'}:${source}`)).slice(0, 40)}.webp`
    if (!(await r2.exists(key))) {
      const image = await transform(event, source, cutOut)
      if (!image) {
        return sourceList
      }
      await r2.put(key, image)
    }
    return [`${OWN_PICTURE_ORIGIN}/${key}`, source]
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Item picture failed', source, err)
    return sourceList
  }
}
