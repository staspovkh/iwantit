import type { SupabaseClient } from '@supabase/supabase-js'
import {
  PROFILE_CARD_COLUMNS,
  type ProfileCard,
  profileCardInputSchema,
} from '~/types/profile'

// Create or update one of the user's cards. The own card keeps its name in
// profile.name (the name friends see everywhere), not in the card.
export default defineEventHandler(async (event) => {
  const parsed = profileCardInputSchema.safeParse(await readBody(event))
  if (!parsed.success) {
    return { ok: false, payload: null }
  }
  const { id, is_self: isSelf, name, ...fields } = parsed.data
  const { user } = event.context.supabase
  const client = event.context.supabase.client as SupabaseClient

  let own = isSelf
  if (id) {
    const { data: existing } = await client
      .from('profile_card')
      .select('is_self')
      .eq('id', id)
      .eq('user', user.id)
      .maybeSingle()
    if (!existing) {
      return { ok: false, payload: null }
    }
    own = existing.is_self
  }

  if (own) {
    const { error } = await client
      .from('profile')
      .update({ name })
      .eq('id', user.id)
    if (error) {
      return { ok: false, payload: null }
    }
  }

  const row = { ...fields, name: own ? null : name }
  const table = client.from('profile_card')
  const newRow = { ...row, is_self: Boolean(own), user: user.id }
  const query = id
    ? table.update(row).eq('id', id).eq('user', user.id)
    : table.insert(newRow)
  const { data, error } = await query.select(PROFILE_CARD_COLUMNS).single()
  if (error || !data) {
    return { ok: false, payload: null }
  }
  return { ok: true, payload: data as unknown as ProfileCard }
})
