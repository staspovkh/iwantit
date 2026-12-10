// The owner creates a one-time invite link (7 days)
export default defineEventHandler(async (event) => {
  const { wishlist } = wishlistBodySchema.parse(await readBody(event))
  if (!(await ownedWishlist(event, wishlist))) {
    return { ok: false, payload: null }
  }
  const client = membersClient(event)
  const { count } = await client
    .from('wishlist_member')
    .select('user', { count: 'exact', head: true })
    .eq('wishlist', wishlist)
  if ((count ?? 0) >= MAX_MEMBERS) {
    return { ok: false, payload: null, error: 'full' }
  }
  const { data, error } = await client
    .from('wishlist_invite')
    .insert({ wishlist })
    .select('token, expires_at')
    .single()
  if (error || !data) {
    return { ok: false, payload: null }
  }
  return {
    ok: true,
    payload: data as { token: string; expires_at: string },
  }
})
