import type { WishlistItem } from '~/types/entities'
import type { ItemShare, MyShare } from '~/utils/itemShares'

export function useReservation() {
  const { user, guestId, clearGuestId } = useUser()
  const { t } = useI18n()
  const toast = useToast()
  const reservations = useCookie<string[]>('reservations', {
    default: () => [],
    watch: 'shallow',
  })
  const loading = ref(false)
  // The caller's shares in wishes with several gifts (pieces, money)
  const myShares = useState<MyShare[]>('myShares', () => [])
  // Everyone's shares in the open list, for the details popup
  const listShares = useState<ItemShare[]>('listShares', () => [])
  const listSharesFor = useState<string | undefined>('listSharesFor')

  const myShare = (id: string) =>
    myShares.value.find((share) => share.item === id)

  const loadShares = async (wishlistId?: string) => {
    listSharesFor.value = wishlistId
    if (!wishlistId) {
      listShares.value = []
      return
    }
    try {
      const { ok, payload } = await $fetch(`/api/reservation/shares`, {
        method: 'POST',
        body: { wishlist: wishlistId },
      })
      if (ok && listSharesFor.value === wishlistId) {
        listShares.value = payload
      }
    } catch {
      // The popup just shows no names
    }
  }
  const reloadShares = () => loadShares(listSharesFor.value)

  // The wish as it is now and who took a part of it, read before a guest
  // reserves (it may have been taken while the page was open)
  const refreshItem = async (id: string) => {
    try {
      const { ok, item, shares } = await $fetch(`/api/reservation/item`, {
        method: 'POST',
        body: { id },
      })
      if (!ok || !item) {
        return undefined
      }
      listShares.value = [
        ...listShares.value.filter((share) => share.item !== id),
        ...shares,
      ]
      return item as Partial<WishlistItem>
    } catch {
      return undefined
    }
  }

  const sharesOf = (id: string) =>
    listShares.value.filter((share) => share.item === id)

  // The database knows whose reservations are whose: the user id for the
  // signed-in, the guestId cookie for guests
  const sync = async () => {
    try {
      const { ok, payload, shares } = await $fetch(`/api/reservation/mine`, {
        method: 'POST',
      })
      if (ok) {
        reservations.value = payload
        myShares.value = shares ?? []
      }
    } catch {
      // Keep the list from the cookie
    }
  }

  const addReservation = async (
    id: string,
    data: {
      reserve_message?: string
      quantity?: number
      amount?: number
    },
    quiet?: boolean,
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
    if (!result && !quiet) {
      toast.error(t('errors.save'))
    }
    if (result) {
      if (!reservations.value.includes(id)) {
        reservations.value = [...reservations.value, id]
      }
      if (takesShares(result)) {
        await Promise.all([sync(), reloadShares()])
      }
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
      myShares.value = myShares.value.filter((share) => share.item !== id)
      if (takesShares(result)) {
        await reloadShares()
      }
    }
    loading.value = false
    return result
  }

  const checkReservation = (id: string) => {
    return reservations.value.includes(id)
  }

  const clearReservations = () => {
    reservations.value = []
    myShares.value = []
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
    myShare,
    loadShares,
    reloadShares,
    refreshItem,
    sharesOf,
    sync,
  }
}
