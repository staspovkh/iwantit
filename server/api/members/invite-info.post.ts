// What the join page shows; works before signing in
export default defineEventHandler(async (event) => {
  const parsed = tokenBodySchema.safeParse(await readBody(event))
  if (!parsed.success) {
    return { ok: false, payload: null }
  }
  const { data, error } = await membersClient(event).rpc(
    'get_wishlist_invite',
    { p_token: parsed.data.token },
  )
  if (error || !data) {
    return { ok: false, payload: null }
  }
  return {
    ok: true,
    payload: data as {
      wishlist: string
      slug: string | null
      name: string | null
      inviter: string | null
      status: 'ok' | 'used' | 'expired' | 'full'
    },
  }
})
