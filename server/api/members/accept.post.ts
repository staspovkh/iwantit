// Accept an invite; the database checks expiry, single use and the limit
export default defineEventHandler(async (event) => {
  const { token } = tokenBodySchema.parse(await readBody(event))
  const { data, error } = await membersClient(event).rpc(
    'accept_wishlist_invite',
    { p_token: token },
  )
  if (error || !data) {
    return { ok: false, payload: null }
  }
  return { ok: true, payload: data as string }
})
