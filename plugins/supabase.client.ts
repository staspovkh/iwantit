// Replaces the module's client plugin (removed in nuxt.config.ts): signed-in
// visitors, or anyone with a Supabase auth cookie, get the client once the
// page is ready; guests only when they sign in.
export default defineNuxtPlugin((nuxtApp) => {
  registerSupabaseApp(nuxtApp as ReturnType<typeof useNuxtApp>)
  const user = useSupabaseUser()
  const hasAuthCookie = document.cookie
    .split('; ')
    .some((cookie) => cookie.startsWith('sb-'))
  if (user.value || hasAuthCookie) {
    onNuxtReady(() => loadSupabase())
  }
})
