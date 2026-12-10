export type ListMembers = {
  isOwner: boolean
  max: number
  owner: { user: string; name: string | null }
  members: { user: string; name: string | null; since: string }[]
  invites: { token: string; expires_at: string }[]
}

// Co-owners of one list («співвласники»)
export function useMembers(wishlist: () => string | undefined) {
  const { t } = useI18n()
  const toast = useToast()
  const data = ref<ListMembers | null>(null)
  const loading = ref(false)

  const call = async <T>(path: string, body: Record<string, string>) => {
    loading.value = true
    try {
      return (await $fetch<unknown>(`/api/members/${path}` as string, {
        method: 'POST',
        body,
      })) as { ok: boolean; payload?: T; error?: string }
    } catch {
      return { ok: false } as { ok: boolean; payload?: T; error?: string }
    } finally {
      loading.value = false
    }
  }

  const load = async () => {
    const id = wishlist()
    if (!id) {
      return
    }
    const result = await call<ListMembers>('list', { wishlist: id })
    if (result.ok && result.payload) {
      data.value = result.payload
    } else {
      toast.error(t('errors.load'))
    }
  }

  const inviteUrl = (token: string) => `${useRequestURL().origin}/join/${token}`

  const copy = async (token: string) => {
    const url = inviteUrl(token)
    try {
      await navigator.clipboard.writeText(url)
      toast.success(t('members.copied'))
    } catch {
      toast.show(url, { timeout: 15000 })
    }
  }

  const invite = async () => {
    const id = wishlist()
    if (!id) {
      return
    }
    const result = await call<{ token: string }>('invite', { wishlist: id })
    if (result.ok && result.payload) {
      await load()
      await copy(result.payload.token)
    } else {
      toast.error(t(result.error === 'full' ? 'members.full' : 'errors.save'))
    }
  }

  const revoke = async (token: string) => {
    const result = await call('revoke', { token })
    if (result.ok) {
      await load()
    } else {
      toast.error(t('errors.remove'))
    }
  }

  // The owner removes a co-owner, or a co-owner removes themselves
  const remove = async (user: string) => {
    const id = wishlist()
    if (!id) {
      return false
    }
    const result = await call('remove', { wishlist: id, user })
    if (!result.ok) {
      toast.error(t('errors.remove'))
    }
    return result.ok
  }

  return {
    data,
    loading: computed(() => loading.value),
    load,
    invite,
    copy,
    revoke,
    remove,
  }
}
