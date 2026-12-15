import { z } from 'zod'
import type { ItemShare } from '~/utils/itemShares'

const bodySchema = z.object({ wishlist: z.string().uuid() })

// Who took which part of the wishes in a list (names and comments only), so
// guests can agree on who buys. Public lists, or lists the caller edits
export default defineEventHandler(async (event) => {
  const { wishlist } = bodySchema.parse(await readBody(event))
  const { data, error } = await reservationClient(event).rpc('item_shares', {
    p_wishlist: wishlist,
    p_token: guestToken(event),
  })
  if (error || !data) {
    return { ok: false, payload: [] as ItemShare[] }
  }
  return { ok: true, payload: data as ItemShare[] }
})
