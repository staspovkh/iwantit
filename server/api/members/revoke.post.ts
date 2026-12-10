// The owner cancels an invite link that nobody used yet
export default defineEventHandler(async (event) => {
  const { token } = tokenBodySchema.parse(await readBody(event))
  const { error } = await membersClient(event)
    .from('wishlist_invite')
    .delete()
    .eq('token', token)
    .is('accepted_by', null)
  return { ok: !error }
})
