import { z } from 'zod'

const bodySchema = wishlistBodySchema.extend({ user: z.string().uuid() })

// The owner removes a co-owner, or a co-owner leaves (user = themselves)
export default defineEventHandler(async (event) => {
  const { wishlist, user } = bodySchema.parse(await readBody(event))
  const { error, count } = await membersClient(event)
    .from('wishlist_member')
    .delete({ count: 'exact' })
    .eq('wishlist', wishlist)
    .eq('user', user)
  return { ok: !error && (count ?? 0) > 0 }
})
