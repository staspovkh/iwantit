export type SavedWishlist = {
  id: string
  name: string | null
  slug: string | null
  count: number
  ownerName: string | null
  savedAt: string
}

// A guest pressed «Зберегти»: the list waits in a cookie through the Google
// sign-in round trip. Google may bring the guest back to the home page, so
// the cookie also keeps the list's path to return to (see codeRedirect).
// Written straight to document.cookie: a cookie ref is flushed too late,
// after the redirect has already started
const PENDING_COOKIE = 'pendingSave'

export type PendingSave = { id: string; path: string }

export function readPendingSave(raw?: string | null): PendingSave | null {
  if (!raw) {
    return null
  }
  try {
    const value = JSON.parse(decodeURIComponent(raw))
    return typeof value?.id === 'string' && typeof value?.path === 'string'
      ? value
      : null
  } catch {
    return null
  }
}

export function usePendingSave() {
  const cookie = useCookie<string | null>(PENDING_COOKIE, {
    decode: (value) => value,
    encode: (value) => value ?? '',
  })
  const get = () => {
    if (import.meta.client) {
      const raw = document.cookie
        .split('; ')
        .find((part) => part.startsWith(`${PENDING_COOKIE}=`))
        ?.slice(PENDING_COOKIE.length + 1)
      return readPendingSave(raw)
    }
    return readPendingSave(cookie.value)
  }
  const set = (value: PendingSave | null) => {
    if (import.meta.client) {
      document.cookie = value
        ? `${PENDING_COOKIE}=${encodeURIComponent(JSON.stringify(value))}; path=/; max-age=1800; samesite=lax`
        : `${PENDING_COOKIE}=; path=/; max-age=0`
    }
    cookie.value = value ? encodeURIComponent(JSON.stringify(value)) : null
  }
  return { get, set }
}

export function useSaved() {
  const { user, login } = useUser()
  const { t } = useI18n()
  const toast = useToast()
  const route = useRoute()
  const pendingStore = usePendingSave()
  const saved = useState<SavedWishlist[] | null>('saved-wishlists', () => null)
  const loading = ref(false)

  const getSaved = async (force?: boolean) => {
    if (!user.value) {
      saved.value = null
      return
    }
    if (saved.value && !force) {
      return
    }
    loading.value = true
    try {
      const { ok, payload } = await $fetch('/api/saved/all', {
        method: 'POST',
      })
      if (ok) {
        saved.value = payload as SavedWishlist[]
      }
    } catch {
      toast.error(t('errors.load'))
    }
    loading.value = false
  }

  const isSaved = (id?: string) =>
    Boolean(id && saved.value?.some((list) => list.id === id))

  const save = async (id: string) => {
    if (!user.value) {
      pendingStore.set({ id, path: route.fullPath })
      await login()
      return false
    }
    loading.value = true
    let ok = false
    try {
      ok = (await $fetch('/api/saved/add', { method: 'POST', body: { id } })).ok
    } catch {
      ok = false
    }
    if (ok) {
      await getSaved(true)
      toast.success(t('saved.added'))
    } else {
      toast.error(t('errors.save'))
    }
    loading.value = false
    return ok
  }

  const unsave = async (id: string) => {
    loading.value = true
    let ok = false
    try {
      ok = (await $fetch('/api/saved/remove', { method: 'POST', body: { id } }))
        .ok
    } catch {
      ok = false
    }
    if (ok) {
      saved.value = saved.value?.filter((list) => list.id !== id) ?? null
      toast.success(t('saved.removed'))
    } else {
      toast.error(t('errors.remove'))
    }
    loading.value = false
    return ok
  }

  // After the sign-in round trip: save the list the guest asked for
  const savePending = async (id?: string) => {
    if (!user.value || !id || pendingStore.get()?.id !== id) {
      return
    }
    pendingStore.set(null)
    await getSaved()
    if (!isSaved(id)) {
      await save(id)
    }
  }

  return {
    saved: computed(() => saved.value ?? []),
    loaded: computed(() => saved.value !== null),
    loading: computed(() => loading.value),
    getSaved,
    isSaved,
    save,
    unsave,
    savePending,
  }
}
