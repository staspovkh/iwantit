import type { MyShare } from '~/utils/itemShares'

// Ids of the wishes reserved by the signed-in user or this guest, and their
// shares (pieces taken, money promised) in wishes with several gifts
export default defineEventHandler(async (event) => {
  const client = reservationClient(event)
  const token = guestToken(event)
  const [mine, shares] = await Promise.all([
    client.rpc('my_reserved_items', { p_token: token }),
    client.rpc('my_item_shares', { p_token: token }),
  ])
  if (mine.error || !mine.data) {
    return { ok: false, payload: [] as string[], shares: [] as MyShare[] }
  }
  return {
    ok: true,
    payload: mine.data as string[],
    shares: (shares.data ?? []) as MyShare[],
  }
})
