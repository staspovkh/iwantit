import { z } from 'zod'

const bodySchema = z.object({ token: z.string().min(32).max(64) })

// After signing in, the guest's reservations move to the account
export default defineEventHandler(async (event) => {
  const { token } = bodySchema.parse(await readBody(event))
  const { data, error } = await reservationClient(event).rpc(
    'claim_guest_reservations',
    { p_token: token },
  )
  if (error || !data) {
    return { ok: false, payload: [] as string[] }
  }
  return { ok: true, payload: data as string[] }
})
