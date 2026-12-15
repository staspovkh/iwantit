import { z } from 'zod'

const bodySchema = z.object({
  id: z.string().uuid(),
  reserve_message: z.string().max(1000).nullish(),
  // A wish with pieces: how many to take
  quantity: z.number().int().min(1).max(999).nullish(),
  // A group gift: how much the guest chips in
  amount: z.number().min(0).max(10_000_000).nullish(),
})

// The database checks that the list is public and enough is still free
export default defineEventHandler(async (event) => {
  const { id, reserve_message, quantity, amount } = bodySchema.parse(
    await readBody(event),
  )
  const { data, error } = await reservationClient(event).rpc(
    'reserve_wishlist_item',
    {
      p_item: id,
      p_token: guestToken(event),
      p_message: reserve_message ?? null,
      p_quantity: quantity ?? null,
      p_amount: amount ?? null,
    },
  )
  if (error || !data?.length) {
    return { ok: false, payload: null }
  }
  return { ok: true, payload: data }
})
