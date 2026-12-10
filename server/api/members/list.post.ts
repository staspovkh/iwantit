// Who keeps the list: the owner, co-owners and (for the owner) open invites
export default defineEventHandler(async (event) => {
  const { wishlist } = wishlistBodySchema.parse(await readBody(event))
  const client = membersClient(event)
  const { data: list } = await client
    .from('wishlist')
    .select('id, user')
    .eq('id', wishlist)
    .maybeSingle()
  if (!list) {
    return { ok: false, payload: null }
  }
  const { data: members, error } = await client
    .from('wishlist_member')
    .select('user, created_at')
    .eq('wishlist', wishlist)
    .order('created_at', { ascending: true })
  if (error) {
    return { ok: false, payload: null }
  }
  const ids = [list.user, ...(members ?? []).map((member) => member.user)]
  const { data: profiles } = await client
    .from('profile')
    .select('id, name')
    .in('id', ids)
  const nameOf = (id: string) =>
    profiles?.find((profile) => profile.id === id)?.name ?? null
  const isOwner = list.user === event.context.supabase.user.id
  let invites: { token: string; expires_at: string }[] = []
  if (isOwner) {
    const { data } = await client
      .from('wishlist_invite')
      .select('token, expires_at')
      .eq('wishlist', wishlist)
      .is('accepted_by', null)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
    invites = data ?? []
  }
  return {
    ok: true,
    payload: {
      isOwner,
      max: MAX_MEMBERS,
      owner: { user: list.user as string, name: nameOf(list.user) },
      members: (members ?? []).map((member) => ({
        user: member.user as string,
        name: nameOf(member.user),
        since: member.created_at as string,
      })),
      invites,
    },
  }
})
