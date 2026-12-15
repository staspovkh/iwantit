import { z } from 'zod'
import { entityPayloadSchema } from '~/types/entities'
import { type ItemShare, takesShares } from '~/utils/itemShares'

const bodySchema = z.object({ id: z.string().uuid() })
const itemSchema = entityPayloadSchema.shape.item.element

// A wish as it is right now, and who took a part of it: read before a guest
// reserves, so nobody reserves what was taken meanwhile
export default defineEventHandler(async (event) => {
  const { id } = bodySchema.parse(await readBody(event))
  const client = reservationClient(event)
  const { data, error } = await client
    .from('wishlist_item')
    .select(Object.keys(itemSchema.shape).join(','))
    .eq('id', id)
    .maybeSingle()
  const parsed = itemSchema.safeParse(data)
  if (error || !parsed.success) {
    return { ok: false, item: null, shares: [] as ItemShare[] }
  }
  const item = parsed.data
  let shares: ItemShare[] = []
  if (takesShares(item) && item.wishlist) {
    const { data: rows } = await client.rpc('item_shares', {
      p_wishlist: item.wishlist,
      p_token: guestToken(event),
    })
    shares = ((rows ?? []) as ItemShare[]).filter((row) => row.item === id)
  }
  // Tags stay as the page has them (names, not ids)
  const fresh: Partial<typeof item> = { ...item }
  delete fresh.tag
  return { ok: true, item: fresh, shares }
})
