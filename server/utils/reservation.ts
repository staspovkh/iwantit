import type { H3Event } from 'h3'
import type { SupabaseClient } from '@supabase/supabase-js'

// A guest proves a reservation is theirs with the secret guestId cookie;
// the database stores only its hash
export const guestToken = (event: H3Event) => {
  if (event.context.supabase?.user) {
    return null
  }
  const token = getCookie(event, 'guestId')
  return token && token.length >= 32 ? token : null
}

export const reservationClient = (event: H3Event) =>
  event.context.supabase.client as SupabaseClient
