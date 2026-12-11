import { z } from 'zod'

const bodySchema = z.object({
  id: z.string().uuid(),
  reserve_message: z.string().max(1000).nullish(),
})

// The database checks that the list is public and the wish is still free
export default defineEventHandler(async (event) => {
  const { id, reserve_message } = bodySchema.parse(await readBody(event))
  const { data, error } = await reservationClient(event).rpc(
    'reserve_wishlist_item',
    {
      p_item: id,
      p_token: guestToken(event),
      p_message: reserve_message ?? null,
    },
  )
  if (error || !data?.length) {
    return { ok: false, payload: null }
  }
  return { ok: true, payload: data }
})
