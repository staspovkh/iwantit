import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'

const bodySchema = z.object({ id: z.string().uuid() })

export default defineEventHandler(async (event) => {
  const { id } = bodySchema.parse(await readBody(event))
  const client = event.context.supabase.client as SupabaseClient
  const { error } = await client
    .from('wishlist_saved')
    .delete()
    .eq('user', event.context.supabase.user.id)
    .eq('wishlist', id)
  return { ok: !error }
})
