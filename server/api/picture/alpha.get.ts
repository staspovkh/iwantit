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
  let alpha = false
  try {
    alpha = imageHasAlpha(await readImageHead(parsed.data.url))
  } catch {
    // Unreachable or slow: treat as an ordinary photo
  }
  setHeader(event, 'Cache-Control', 'public, max-age=2592000, immutable')
  return { alpha }
})
