import { serverSupabaseClient } from '#supabase/server'

const allowedRequests = [
  '/api/wishlist',
  '/api/wishlist/public',
  '/api/reservation/add',
  '/api/reservation/remove',
  '/api/reservation/mine',
  '/api/reservation/shares',
  '/api/reservation/item',
  '/api/profile/public',
  '/api/members/invite-info',
]

export default defineEventHandler(async (event) => {
  if (
    event.path.startsWith('/api/wishlist') ||
    event.path.startsWith('/api/reservation') ||
    event.path.startsWith('/api/saved') ||
    event.path.startsWith('/api/profile') ||
    event.path.startsWith('/api/members')
  ) {
    const client = await serverSupabaseClient(event)
    const {
      data: { user },
    } = await client.auth.getUser()
    event.context.supabase = { client, user }
    if (!allowedRequests.includes(event.path) && !user) {
      throw createError({
        statusCode: 401,
        statusMessage: 'Unauthorized',
        message: 'Unauthorized',
      })
    }
  }
})
