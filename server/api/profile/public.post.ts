import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'
import type { PublicProfileCard } from '~/types/profile'

const bodySchema = z.object({ wishlist: z.string().uuid() })

// Whose list it is and the card it shows, as a friend sees them. Works
// without sign-in; the database functions check the list and the switches.
export default defineEventHandler(async (event) => {
  const parsed = bodySchema.safeParse(await readBody(event))
  if (!parsed.success) {
    return { ok: false, payload: null }
  }
  const { wishlist } = parsed.data
  const client = event.context.supabase.client as SupabaseClient
  const [names, card] = await Promise.all([
    client.rpc('wishlist_owner_names', { p_wishlists: [wishlist] }),
    client.rpc('list_profile_card', { p_wishlist: wishlist }),
  ])
  if (names.error || card.error) {
    return { ok: false, payload: null }
  }
  return {
    ok: true,
    payload: {
      ownerName:
        (names.data as { name: string | null }[] | null)?.[0]?.name ?? null,
      card: (card.data as PublicProfileCard | null) ?? null,
    },
  }
})
