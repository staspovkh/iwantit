import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'

const bodySchema = z.object({ id: z.string().uuid() })

// Remove a «for whom» card; lists showing it go back to the own card.
// The own card is never removed, only turned off.
export default defineEventHandler(async (event) => {
  const { id } = bodySchema.parse(await readBody(event))
  const client = event.context.supabase.client as SupabaseClient
  const { error } = await client
    .from('profile_card')
    .delete()
    .eq('id', id)
    .eq('user', event.context.supabase.user.id)
    .eq('is_self', false)
  return { ok: !error }
})
