import type { WishlistItem } from '~/types/entities'

export function useReservation() {
  const { user, guestId, clearGuestId } = useUser()
  const { t } = useI18n()
  const toast = useToast()
  const reservations = useCookie<string[]>('reservations', {
    default: () => [],
    watch: 'shallow',
  })
  const loading = ref(false)

  const addReservation = async (
    id: string,
    data: {
      reserve_message?: string
    },
  ) => {
    let result
    loading.value = true
    try {
      const { ok, payload } = await $fetch(`/api/reservation/add`, {
        method: 'POST',
        body: {
          id,
          ...data,
        },
      })
      if (ok) {
        result = payload?.[0] as WishlistItem
      }
    } catch {
      /* handled below */
    }
    if (!result) {
      toast.error(t('errors.save'))
    }
    if (result) {
      reservations.value = [...reservations.value, id]
    }
    loading.value = false
    return result
  }

  const removeReservation = async (id: string) => {
    let result
    loading.value = true
    try {
      const { ok, payload } = await $fetch(`/api/reservation/remove`, {
        method: 'POST',
        body: {
          id,
        },
      })
      if (ok) {
        result = payload?.[0] as WishlistItem
      }
    } catch {
      /* handled below */
    }
    if (!result) {
      toast.error(t('errors.save'))
    }
    if (result) {
      reservations.value = reservations.value.filter(
        (reservation) => reservation !== id,
      )
    }
    loading.value = false
    return result
  }

  const checkReservation = (id: string) => {
    return reservations.value.includes(id)
  }

  const clearReservations = () => {
    reservations.value = []
  }

  // The database knows whose reservations are whose: the user id for the
  // signed-in, the guestId cookie for guests
  const sync = async () => {
    try {
      const { ok, payload } = await $fetch(`/api/reservation/mine`, {
        method: 'POST',
      })
      if (ok) {
        reservations.value = payload
      }
    } catch {
      // Keep the list from the cookie
    }
  }

  // A guest who signs in keeps their reservations: they move to the account
  const claimThenSync = async () => {
    const token = guestId.value
    if (user.value && token) {
      try {
        const { ok } = await $fetch(`/api/reservation/claim`, {
          method: 'POST',
          body: { token },
        })
        if (ok) {
          clearGuestId()
        }
      } catch {
        // The reservations stay with the guest id
      }
    }
    await sync()
  }

  // Many components use this composable: sync once per visitor, in the
  // browser, on the first use and whenever they sign in or out
  const syncedFor = useState<string | undefined>('reservationsSyncedFor')
  watch(
    [user, guestId],
    () => {
      const who = user.value?.id ?? guestId.value
      if (import.meta.client && who && syncedFor.value !== who) {
        syncedFor.value = who
        claimThenSync()
      }
    },
    { immediate: true },
  )

  return {
    loading: computed(() => loading.value),
    addReservation,
    removeReservation,
    checkReservation,
    clearReservations,
  }
}
