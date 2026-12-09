import type { Wishlist, WishlistItem, WishlistTag } from '~/types/entities'

type WishlistExt = Wishlist & {
  item?: WishlistItem[]
  tag?: WishlistTag[]
}

export function useWishlist(wishlistIdOrSlug: string) {
  const {
    addReservation,
    removeReservation,
    loading: reservationLoading,
  } = useReservation()
  const wishlist = useState<WishlistExt | null>(
    `wishlist-${wishlistIdOrSlug}`,
    () => null,
  )
  const wishlistLoading = ref(false)
  const { t } = useI18n()

  // Resolves to whether the list exists and the viewer may see it
  const getWishlist = async (force?: boolean) => {
    if (!wishlist.value || force) {
      wishlistLoading.value = true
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
    entities: wishlistItems,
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

  const addItem = async (item: Partial<WishlistItem>) => {
    return addItemEntity({ ...item, wishlist: wishlist.value?.id })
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
      reserve: string
      reserve_message?: string
    },
  ) => {
    const updatedItem = await addReservation(item.id, data)
    if (updatedItem) {
      updateItemEntity(updatedItem)
    }
    return Boolean(updatedItem)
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
    return addItem({
      ...item,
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
    processItemCompletion,
    sortItems,
    selectCategory,
    categoryId: computed(() => categoryId.value),
  }
}
