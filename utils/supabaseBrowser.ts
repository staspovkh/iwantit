import { createBrowserClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'

// The browser Supabase client, loaded only when it is needed (see
// composables/useSupabaseLazy.ts). Does what the module's client plugin did:
// keeps the user and session state in step with the auth state.
export const createSupabaseBrowser = (
  nuxtApp: ReturnType<typeof useNuxtApp>,
): SupabaseClient => {
  const { url, key, cookieOptions, cookiePrefix, clientOptions } =
    nuxtApp.$config.public.supabase
  const client = createBrowserClient(url, key, {
    ...clientOptions,
    cookieOptions: { ...cookieOptions, name: cookiePrefix },
    isSingleton: true,
  })

  const currentUser = nuxtApp.runWithContext(() =>
    useSupabaseUser(),
  ) as ReturnType<typeof useSupabaseUser>
  const currentSession = nuxtApp.runWithContext(() =>
    useSupabaseSession(),
  ) as ReturnType<typeof useSupabaseSession>

  const refreshUser = async () => {
    const { data } = await client.auth.getClaims()
    currentUser.value = (data?.claims ?? null) as typeof currentUser.value
  }

  nuxtApp.hook('page:start', refreshUser)
  client.auth.onAuthStateChange((_, session) => {
    if (JSON.stringify(currentSession.value) !== JSON.stringify(session)) {
      currentSession.value = session
      if (session?.user) {
        refreshUser()
      } else {
        currentUser.value = null
      }
    }
  })

  return client as unknown as SupabaseClient
}
