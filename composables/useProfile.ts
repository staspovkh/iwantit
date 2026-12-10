import type {
  ProfileCard,
  ProfileCardInput,
  PublicProfileCard,
} from '~/types/profile'

type ProfileState = { name: string | null; cards: ProfileCard[] }

// The signed-in user's questionnaires («Анкети») and first name
export function useProfile() {
  const { user } = useUser()
  const { t } = useI18n()
  const toast = useToast()
  const state = useState<ProfileState | null>('profile-cards', () => null)
  const loading = ref(false)

  const getProfile = async (force?: boolean) => {
    if (!user.value) {
      state.value = null
      return
    }
    if (state.value && !force) {
      return
    }
    loading.value = true
    try {
      const { ok, payload } = await $fetch('/api/profile/cards', {
        method: 'POST',
      })
      if (ok && payload) {
        state.value = payload
      }
    } catch {
      toast.error(t('errors.load'))
    }
    loading.value = false
  }

  const saveCard = async (card: ProfileCardInput) => {
    loading.value = true
    let saved: ProfileCard | null = null
    try {
      const { ok, payload } = await $fetch('/api/profile/save', {
        method: 'POST',
        body: card,
      })
      saved = ok ? (payload as ProfileCard) : null
    } catch {
      saved = null
    }
    if (saved) {
      await getProfile(true)
      toast.success(t('toast.saved'))
    } else {
      toast.error(t('errors.save'))
    }
    loading.value = false
    return saved
  }

  const removeCard = async (id: string) => {
    loading.value = true
    let ok = false
    try {
      ok = (
        await $fetch('/api/profile/remove', { method: 'POST', body: { id } })
      ).ok
    } catch {
      ok = false
    }
    if (ok && state.value) {
      state.value = {
        ...state.value,
        cards: state.value.cards.filter((card) => card.id !== id),
      }
      toast.success(t('profile.removed'))
    } else if (!ok) {
      toast.error(t('errors.remove'))
    }
    loading.value = false
    return ok
  }

  return {
    name: computed(() => state.value?.name ?? null),
    cards: computed(() => state.value?.cards ?? []),
    ownCard: computed(() => state.value?.cards.find((card) => card.is_self)),
    otherCards: computed(
      () => state.value?.cards.filter((card) => !card.is_self) ?? [],
    ),
    loaded: computed(() => state.value !== null),
    loading: computed(() => loading.value),
    getProfile,
    saveCard,
    removeCard,
  }
}

// Card title for the owner: own card → their first name
export const cardTitle = (
  card: Pick<ProfileCard, 'is_self' | 'name'>,
  ownName: string | null,
) => (card.is_self ? ownName : card.name) || ''

// Whether a friend would see anything in it
export const cardHasContent = (card: {
  about?: string | null
  birthday?: unknown
  birthday_month?: number | null
  sizes?: Record<string, unknown> | null
  likes?: Record<string, string[] | undefined> | null
  likes_note?: string | null
  dislikes?: string[] | null
  dislikes_note?: string | null
}) =>
  Boolean(
    card.about ||
      card.birthday ||
      card.birthday_month ||
      card.likes_note ||
      card.dislikes_note ||
      card.dislikes?.length ||
      Object.entries(card.sizes ?? {}).some(([key, value]) =>
        key === 'custom' ? (value as unknown[])?.length : value,
      ) ||
      Object.values(card.likes ?? {}).some((value) => value?.length),
  )

// What friends would see, for the owner's preview (mirrors list_profile_card)
export const toPublicCard = (
  card: ProfileCard,
  ownName: string | null,
): PublicProfileCard => ({
  name: cardTitle(card, ownName) || undefined,
  is_self: card.is_self,
  about: card.about || undefined,
  birthday:
    card.show_birthday && card.birthday_month
      ? { day: card.birthday_day, month: card.birthday_month }
      : undefined,
  sizes: card.show_sizes ? card.sizes : undefined,
  likes: card.show_likes ? card.likes : undefined,
  likes_note: (card.show_likes && card.likes_note) || undefined,
  dislikes: card.show_dislikes ? card.dislikes : undefined,
  dislikes_note: (card.show_dislikes && card.dislikes_note) || undefined,
})
