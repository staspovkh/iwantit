import type { User } from '~/types'

const ONE_YEAR = 365 * 24 * 60 * 60 * 1000

export function useUser() {
  const requestUrl = useRequestURL()
  const user = useSupabaseUser()

  const guestId = useCookie<string>('guestId', {
    expires: new Date(Date.now() + ONE_YEAR),
  })

  // One new id per page load: every component calls useUser, and each would
  // otherwise make its own
  const newGuestId = useState('newGuestId', () => crypto.randomUUID())

  const login = async (token?: string) => {
    const supabase = await loadSupabase()
    if (token) {
      return supabase.auth.signInWithIdToken({
        provider: 'google',
        token,
      })
    }
    return supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: requestUrl.toString(),
      },
    })
  }

  const logout = async () => {
    return (await loadSupabase()).auth.signOut()
  }

  // Signed-in visitors lose the guest id only after useReservation has moved
  // the guest's reservations to their account (see clearGuestId)
  watch(
    user,
    () => {
      if (!user.value && !guestId.value) {
        guestId.value = newGuestId.value
      }
    },
    { immediate: true },
  )

  const clearGuestId = () => {
    guestId.value = ''
  }

  return {
    user: computed<User | undefined>(() => {
      if (user.value) {
        return {
          id: user.value.sub,
          email: user.value.email,
          name: user.value.user_metadata?.full_name ?? '',
          picture: user.value.user_metadata?.avatar_url ?? '',
        }
      }
      return undefined
    }),
    guestId: computed(() => guestId.value),
    clearGuestId,
    login,
    logout,
  }
}
