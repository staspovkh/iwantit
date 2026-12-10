// Does an image have a transparent background? Only the file's first bytes
// are read: PNG colour type / tRNS, WebP alpha flags, GIF transparency.
// JPEG and the rest have no alpha. An alpha channel is taken as
// "transparent": a product cut out on a transparent background.

const MAX_BYTES = 64 * 1024

const ascii = (bytes: Uint8Array, start: number, length: number) =>
  String.fromCharCode(...bytes.subarray(start, start + length))

const pngHasAlpha = (bytes: Uint8Array) => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let offset = 8
  while (offset + 8 <= bytes.length) {
    const length = view.getUint32(offset)
    const type = ascii(bytes, offset + 4, 4)
    if (type === 'IHDR') {
      const colorType = bytes[offset + 8 + 9]
      if (colorType === 4 || colorType === 6) {
        return true
      }
    } else if (type === 'tRNS') {
      return true
    } else if (type === 'IDAT' || type === 'IEND') {
      return false
    }
    offset += 12 + length
  }
  return false
}

const webpHasAlpha = (bytes: Uint8Array) => {
  const chunk = ascii(bytes, 12, 4)
  if (chunk === 'VP8X') {
    return ((bytes[20] ?? 0) & 0x10) !== 0
  }
  if (chunk === 'VP8L') {
    // 1 signature byte, then 14+14 bits of size and the alpha_is_used bit
    return ((bytes[24] ?? 0) & 0x10) !== 0
  }
  return false
}

const gifHasAlpha = (bytes: Uint8Array) => {
  for (let index = 13; index + 3 < bytes.length; index++) {
    // Graphic Control Extension with the transparency flag
    if (bytes[index] === 0x21 && bytes[index + 1] === 0xf9) {
      return ((bytes[index + 3] ?? 0) & 0x01) !== 0
    }
  }
  return false
}

export const imageHasAlpha = (bytes: Uint8Array) => {
  if (ascii(bytes, 1, 3) === 'PNG') {
    return pngHasAlpha(bytes)
  }
  if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') {
    return webpHasAlpha(bytes)
  }
  if (ascii(bytes, 0, 3) === 'GIF') {
    return gifHasAlpha(bytes)
  }
  return false
}

// The first bytes of a remote image, without downloading all of it;
// null when the host doesn't give the image
export const readImageHead = async (url: string) => {
  const response = await fetch(url, {
    headers: {
      Range: `bytes=0-${MAX_BYTES - 1}`,
      Accept: 'image/*',
      // Some image hosts refuse requests without a browser-like agent
      'User-Agent':
        'Mozilla/5.0 (compatible; iWantIt/1.0; +https://iwantit.com.ua)',
    },
    signal: AbortSignal.timeout(5000),
  })
  if (!response.ok || !response.body) {
    return null
  }
  const reader = response.body.getReader()
  const parts: Uint8Array[] = []
  let size = 0
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read()
    if (done || !value) {
      break
    }
    parts.push(value)
    size += value.length
  }
  await reader.cancel().catch(() => {})
  const bytes = new Uint8Array(Math.min(size, MAX_BYTES))
  let offset = 0
  for (const part of parts) {
    const piece = part.subarray(0, bytes.length - offset)
    bytes.set(piece, offset)
    offset += piece.length
    if (offset >= bytes.length) {
      break
    }
  }
  return bytes
}
