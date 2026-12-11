import { z } from 'zod'

const bodySchema = z.object({ id: z.string().uuid() })

// Only the person who reserved (or an editor of the list) may cancel
export default defineEventHandler(async (event) => {
  const { id } = bodySchema.parse(await readBody(event))
  const { data, error } = await reservationClient(event).rpc(
    'unreserve_wishlist_item',
    { p_item: id, p_token: guestToken(event) },
  )
  if (error || !data?.length) {
    return { ok: false, payload: null }
  }
  return { ok: true, payload: data }
})
