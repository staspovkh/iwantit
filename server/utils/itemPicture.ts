import type { H3Event } from 'h3'
import { AwsClient } from 'aws4fetch'
import { isOwnPicture, OWN_PICTURE_ORIGIN } from '~/utils/pictures'

// A wish's photo is kept as our own file: the shop's (or uploaded) photo is
// fetched once through Cloudflare Image Transformations, fitted into
// 800×800, the background cut away if the owner asked for it, and saved as
// WebP in R2, served from img.iwantit.com.ua with a year's cache. The same
// source and mode always give the same file, so saving again costs nothing.
// Some shops (themselves behind Cloudflare) refuse Cloudflare's image
// fetcher with 403 (cf-resized: err=9408) while serving the photo to an
// ordinary request: then we fetch the photo ourselves, put it in R2 for a
// moment and transform it from there. Anything failing leaves the source
// address as it is.

const SIZE = 800
const TIMEOUT_MS = 15_000
const SITE = 'https://iwantit.com.ua'
const MAX_ORIGINAL_BYTES = 20 * 1024 * 1024
const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 ' +
    '(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
}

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
    put: async (key: string, body: ArrayBuffer, contentType = 'image/webp') => {
      const response = await client.fetch(`${base}/${key}`, {
        method: 'PUT',
        body,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      })
      if (!response.ok) {
        throw new Error(`R2 upload failed: ${response.status}`)
      }
    },
    remove: async (key: string) => {
      await client.fetch(`${base}/${key}`, { method: 'DELETE' })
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

// The photo as the shop serves it to a browser, or undefined
const fetchOriginal = async (source: string) => {
  try {
    const response = await fetch(source, {
      headers: BROWSER_HEADERS,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    const contentType = response.headers.get('content-type') ?? ''
    if (!response.ok || !contentType.startsWith('image/')) {
      return undefined
    }
    const body = await response.arrayBuffer()
    if (!body.byteLength || body.byteLength > MAX_ORIGINAL_BYTES) {
      return undefined
    }
    return { body, contentType }
  } catch {
    return undefined
  }
}

// When the shop refuses Cloudflare: the photo brought over by us, parked in
// R2 under sources/ while Cloudflare transforms it, then removed
const transformFromR2 = async (
  event: H3Event,
  r2: NonNullable<ReturnType<typeof r2Client>>,
  source: string,
  key: string,
  cutOut: boolean,
) => {
  const original = await fetchOriginal(source)
  if (!original) {
    return undefined
  }
  const sourceKey = key.replace(/^items\//, 'sources/')
  await r2.put(sourceKey, original.body, original.contentType)
  try {
    return await transform(event, `${OWN_PICTURE_ORIGIN}/${sourceKey}`, cutOut)
  } finally {
    await r2.remove(sourceKey).catch(() => {})
  }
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
      const image =
        (await transform(event, source, cutOut)) ??
        (await transformFromR2(event, r2, source, key, cutOut))
      if (!image) {
        // eslint-disable-next-line no-console
        console.error('Item picture: no transformed copy', source)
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
