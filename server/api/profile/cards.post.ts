import type { SupabaseClient } from '@supabase/supabase-js'
import { PROFILE_CARD_COLUMNS, type ProfileCard } from '~/types/profile'

// The signed-in user's own cards (own one first) and their first name
export default defineEventHandler(async (event) => {
  const { user } = event.context.supabase
  // Until the generated types know the new tables
  const client = event.context.supabase.client as SupabaseClient
  const [cards, profile] = await Promise.all([
    client
      .from('profile_card')
      .select(PROFILE_CARD_COLUMNS)
      .eq('user', user.id)
      .order('is_self', { ascending: false })
      .order('order', { ascending: true })
      .order('created_at', { ascending: true }),
    client.from('profile').select('name').eq('id', user.id).maybeSingle(),
  ])
  if (cards.error) {
    return { ok: false, payload: null }
  }
  return {
    ok: true,
    payload: {
      name: (profile.data?.name as string | null) ?? null,
      cards: (cards.data ?? []) as unknown as ProfileCard[],
    },
  }
})
