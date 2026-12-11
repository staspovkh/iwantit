import type { SupabaseClient } from '@supabase/supabase-js'

let browserClient: Promise<SupabaseClient> | undefined
type App = ReturnType<typeof useNuxtApp>

let browserApp: App | undefined

// Called by plugins/supabase.client.ts, so the client can be created later,
// also after an await where there is no Nuxt context
export const registerSupabaseApp = (nuxtApp: App) => {
  browserApp = nuxtApp
}

// Supabase in the browser is a big part of the page's JavaScript, and
// guests on the landing page or a friend's list never need it. It loads on
// sign-in, for signed-in visitors after the page is ready
// (plugins/supabase.client.ts), and wherever the code asks for it here.
export const loadSupabase = (): Promise<SupabaseClient> => {
  if (import.meta.server) {
    return Promise.resolve(useSupabaseClient() as SupabaseClient)
  }
  if (!browserClient) {
    const nuxtApp = browserApp ?? useNuxtApp()
    browserClient = import('~/utils/supabaseBrowser').then(
      ({ createSupabaseBrowser }) => createSupabaseBrowser(nuxtApp),
    )
  }
  return browserClient
}
