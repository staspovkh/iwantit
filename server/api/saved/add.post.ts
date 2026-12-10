import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'

const bodySchema = z.object({ id: z.string().uuid() })

// Save a friend's public list (the database refuses private ones)
export default defineEventHandler(async (event) => {
  const { id } = bodySchema.parse(await readBody(event))
  const client = event.context.supabase.client as SupabaseClient
  const { error } = await client
    .from('wishlist_saved')
    .upsert(
      { wishlist: id, user: event.context.supabase.user.id },
      { onConflict: 'user,wishlist', ignoreDuplicates: true },
    )
  return { ok: !error }
})
