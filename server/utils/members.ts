import type { SupabaseClient } from '@supabase/supabase-js'
import type { H3Event } from 'h3'
import { z } from 'zod'

export const MAX_MEMBERS = 5

export const wishlistBodySchema = z.object({ wishlist: z.string().uuid() })
export const tokenBodySchema = z.object({
  token: z.string().regex(/^[0-9a-f]{32}$/),
})

export const membersClient = (event: H3Event) =>
  event.context.supabase.client as SupabaseClient

// The list's owner id when the signed-in user owns it, otherwise null
export const ownedWishlist = async (event: H3Event, wishlist: string) => {
  const { data } = await membersClient(event)
    .from('wishlist')
    .select('id')
    .eq('id', wishlist)
    .eq('user', event.context.supabase.user.id)
    .maybeSingle()
  return Boolean(data)
}
