// Ids of the wishes reserved by the signed-in user or this guest
export default defineEventHandler(async (event) => {
  const { data, error } = await reservationClient(event).rpc(
    'my_reserved_items',
    { p_token: guestToken(event) },
  )
  if (error || !data) {
    return { ok: false, payload: [] as string[] }
  }
  return { ok: true, payload: data as string[] }
})
