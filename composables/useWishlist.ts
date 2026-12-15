import type { Wishlist, WishlistItem, WishlistTag } from '~/types/entities'

type WishlistExt = Wishlist & {
  item?: WishlistItem[]
  tag?: WishlistTag[]
  // The viewer: owner, co-owner or nobody (from /api/wishlist)
  role?: 'owner' | 'editor' | null
}

const isUuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)

export function useWishlist(wishlistIdOrSlug: string) {
  const {
    addReservation,
    removeReservation,
    refreshItem,
    loading: reservationLoading,
  } = useReservation()
  const wishlist = useState<WishlistExt | null>(
    `wishlist-${wishlistIdOrSlug}`,
    () => null,
  )
  const wishlistLoading = ref(false)
  const { t } = useI18n()

  // Resolves to whether the list exists and the viewer may see it.
  // `silent` refreshes in the background without the loading state
  const getWishlist = async (force?: boolean, silent?: boolean) => {
    if (!wishlist.value || force) {
      wishlistLoading.value = !silent
      try {
        const { payload } = await $fetch(`/api/wishlist`, {
          method: 'POST',
          body: {
            id: wishlistIdOrSlug,
          },
        })
        if (payload) {
          wishlist.value = payload
        }
      } catch {
        /* treated as not found */
      }
      wishlistLoading.value = false
    }
    return Boolean(wishlist.value)
  }

  const {
    loading: itemLoading,
    entities: rawItems,
    update: updateItemEntity,
    add: addItemEntity,
    remove: removeItem,
    sort: sortItems,
  } = useEntities<WishlistItem>(
    'item',
    computed(
      () =>
        wishlist.value?.item?.map((item) => ({
          ...item,
          tag: item.tag
            ?.map(
              (id) => wishlist.value?.tag?.find((t) => t.id === id)?.name ?? '',
            )
            .filter(Boolean),
        })) ?? [],
    ),
    {
      key: wishlistIdOrSlug,
      callback: getWishlist,
    },
  )

  const loading = computed(
    () =>
      wishlistLoading.value || itemLoading.value || reservationLoading.value,
  )

  // Items keep tag names for display; a saved item comes back from the
  // server with tag ids, so map those to names here
  const tagName = (value: string) =>
    wishlist.value?.tag?.find((tag) => tag.id === value)?.name ?? value
  const wishlistItems = computed(() =>
    rawItems.value.map((item) => ({
      ...item,
      tag: item.tag?.map(tagName),
    })),
  )
  const hasUnknownTags = () =>
    rawItems.value.some((item) =>
      item.tag?.some(
        (value) =>
          isUuid(value) && !wishlist.value?.tag?.some((t) => t.id === value),
      ),
    )

  const { getTags } = useTags()
  const addItem = async (item: Partial<WishlistItem>) => {
    const ok = await addItemEntity({ ...item, wishlist: wishlist.value?.id })
    // A tag created with this item: reload the list's tags (for the filters
    // and names) and the owner's tag list (for the form)
    if (ok && hasUnknownTags()) {
      await Promise.all([getWishlist(true), getTags(true)])
    }
    return ok
  }

  const categoryId = ref<string | undefined>()
  const categories = computed(() =>
    [
      {
        id: undefined,
        name: t('wishlist.all'),
      },
      ...(wishlist.value?.tag
        ?.filter((tag) =>
          wishlistItems.value.some((item) =>
            item.tag?.some((tagName) => tagName === tag.name),
          ),
        )
        .map((tag) => ({
          id: tag.id,
          name: tag.name ?? '',
        })) ?? []),
    ].map((category) => ({
      ...category,
      selected: category.id === categoryId.value,
    })),
  )
  const items = computed(() => {
    if (!categoryId.value) {
      return wishlistItems.value
    }
    const categoryName = wishlist.value?.tag?.find(
      (tag) => tag.id === categoryId.value,
    )?.name
    return wishlistItems.value.filter((item) =>
      item.tag?.find((tagName) => tagName === categoryName),
    )
  })
  const selectCategory = (id?: string) => {
    categoryId.value = id
  }

  const addItemReservation = async (
    item: WishlistItem,
    data: {
      reserve_message?: string
      quantity?: number
      amount?: number
    },
    // No error toast: the caller explains what happened
    quiet?: boolean,
  ) => {
    const updatedItem = await addReservation(item.id, data, quiet)
    if (updatedItem) {
      updateItemEntity(updatedItem)
    }
    return Boolean(updatedItem)
  }

  // Read the wish again (someone may have reserved it meanwhile) and put
  // the fresh state on the page; returns it, or nothing when unreachable
  const refreshReservationItem = async (item: WishlistItem) => {
    const fresh = await refreshItem(item.id)
    if (!fresh) {
      return undefined
    }
    updateItemEntity({ ...fresh, id: item.id } as WishlistItem)
    return { ...item, ...fresh } as WishlistItem
  }

  const removeItemReservation = async (item: WishlistItem) => {
    const updatedItem = await removeReservation(item.id)
    if (updatedItem) {
      updateItemEntity(updatedItem)
    }
    return Boolean(updatedItem)
  }

  const processItemCompletion = async (
    item: WishlistItem,
    completed?: boolean,
  ) => {
    // Only the flag: the rest of the row on this page may be stale
    return addItem({
      id: item.id,
      completed: Boolean(completed),
    })
  }

  return {
    loading,
    wishlist,
    categories,
    items,
    getWishlist,
    addItem,
    removeItem,
    addItemReservation,
    removeItemReservation,
    refreshReservationItem,
    processItemCompletion,
    sortItems,
    selectCategory,
    categoryId: computed(() => categoryId.value),
  }
}
