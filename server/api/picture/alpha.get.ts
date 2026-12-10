import { z } from 'zod'
import { imageHasAlpha, readImageHead } from '~/server/utils/alpha'

// GET /api/picture/alpha?url=… → { alpha }. Used to put cut-out product
// photos on the tile colour instead of covering the tile. Cached for a month:
// a picture's URL never changes its contents in practice.
const querySchema = z.object({
  url: z
    .string()
    .url()
    .max(2048)
    .refine((value) => /^https?:\/\//i.test(value)),
})

export default defineEventHandler(async (event) => {
  const parsed = querySchema.safeParse(getQuery(event))
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Bad url' })
  }
  let head: Uint8Array | null = null
  try {
    head = await readImageHead(parsed.data.url)
  } catch {
    // Unreachable or slow: treat as an ordinary photo for now
  }
  // Cache an answer for a month, a failure only briefly so it's retried
  setHeader(
    event,
    'Cache-Control',
    head ? 'public, max-age=2592000, immutable' : 'public, max-age=300',
  )
  return { alpha: head ? imageHasAlpha(head) : false }
})
