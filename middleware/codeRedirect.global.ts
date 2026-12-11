export default defineNuxtRouteMiddleware(async (to) => {
  if (to.query.code) {
    const supabase = await loadSupabase()
    await supabase.auth.exchangeCodeForSession(to.query.code as string)
    // A guest signed in to save a friend's list: back to that list, which
    // then saves it
    const pending = usePendingSave().get()
    if (pending?.path.match(/^\/(?!\/)/)) {
      return navigateTo(pending.path)
    }
    return navigateTo(
      { ...to, query: { ...to.query, code: undefined } },
      { redirectCode: 301 },
    )
  }
})
