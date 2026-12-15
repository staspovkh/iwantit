<script setup lang="ts">
import type { Wishlist, WishlistItem } from '~/types/entities'
import type { PublicProfileCard } from '~/types/profile'

const route = useRoute<'wishlistId'>()
const router = useRouter()
const wishlistId = String(route.params.wishlistId)

const { t } = useI18n()
const toast = useToast()
const { confirm } = useConfirm()
const { user } = useUser()

// The list is fetched on the server too (with the visitor's cookies): link
// previews get og:* tags, and the first render already has the right
// header (own or friend's list) instead of a skeleton
const requestFetch = useRequestFetch()
const { data: seoWishlist } = await useAsyncData(
  `wishlist-seo-${wishlistId}`,
  () =>
    requestFetch('/api/wishlist', {
      method: 'POST',
      body: { id: wishlistId },
    })
      .then((result) => (result.ok ? result.payload : null))
      .catch(() => null),
)
// Seeded before useWishlist, which builds the items from this state
const listState = useState<unknown>(`wishlist-${wishlistId}`, () => null)
if (!listState.value && seoWishlist.value) {
  listState.value = seoWishlist.value
}

const {
  loading: wishlistLoading,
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
  categoryId,
} = useWishlist(wishlistId)
const { loading: wishlistsLoading, addWishlist } = useWishlists()

const loading = computed(() => wishlistLoading.value || wishlistsLoading.value)
const loaded = ref(false)
const notFound = ref(false)

// Friends can keep this list under «Збережені»
const {
  saved: savedLists,
  isSaved,
  save,
  unsave,
  getSaved,
  savePending,
  loading: savedLoading,
} = useSaved()
const listSaved = computed(() => isSaved(wishlist.value?.id))
const toggleSaved = () => {
  const id = wishlist.value?.id
  if (!id) {
    return
  }
  if (listSaved.value) {
    unsave(id)
  } else {
    save(id)
  }
}
// Signed in (also right after the sign-in a guest started with «Зберегти»)
watch(
  [() => user.value?.id, () => wishlist.value?.id],
  async ([userId, listId]) => {
    if (import.meta.client && userId && listId) {
      await getSaved()
      savePending(listId)
    }
  },
  { immediate: true },
)

// The owner controls the list itself; co-owners («editor») manage wishes
const isListOwner = computed(() => {
  return Boolean(user.value) && wishlist.value?.user === user.value?.id
})
const canEdit = computed(
  () => isListOwner.value || wishlist.value?.role === 'editor',
)
const membersOpen = ref(false)
const onLeft = async () => {
  membersOpen.value = false
  clearNuxtState((key) => key.startsWith('entities-wishlist'))
  toast.success(t('members.left'))
  await navigateTo('/my')
}

// A friend's list kept under «Збережені» leads back there, everything else
// to «Мої списки». Before the list loads the address is matched by slug or id
const backLink = computed(() => {
  const toSaved =
    !canEdit.value &&
    (listSaved.value ||
      savedLists.value.some(
        (list) => list.id === wishlistId || list.slug === wishlistId,
      ))
  return toSaved
    ? { to: '/my/saved', label: 'nav.saved' }
    : { to: '/my', label: 'nav.wishlists' }
})

const canSave = computed(
  () => Boolean(wishlist.value?.public) && !canEdit.value,
)

// Whose list it is and its questionnaire, as friends see them
const listOwner = ref<{
  ownerName: string | null
  card: PublicProfileCard | null
} | null>(null)
const profileOpen = ref(false)
const ownerName = computed(
  () => listOwner.value?.ownerName || listOwner.value?.card?.name || '',
)
const showProfileButton = computed(() =>
  Boolean(listOwner.value?.card && cardHasContent(listOwner.value.card)),
)
watch(
  [() => wishlist.value?.id, () => wishlist.value?.public, canEdit],
  async ([id, listPublic, owner]) => {
    listOwner.value = null
    if (!import.meta.client || !id || !listPublic || owner) {
      return
    }
    try {
      const { ok, payload } = await $fetch('/api/profile/public', {
        method: 'POST',
        body: { wishlist: id },
      })
      if (ok && payload && wishlist.value?.id === id) {
        listOwner.value = payload
      }
    } catch {
      listOwner.value = null
    }
  },
  { immediate: true },
)

// Owners don't see reservations unless they ask to, to keep the surprise
const showReservations = useCookie<boolean>('showReservations', {
  default: () => false,
  maxAge: 60 * 60 * 24 * 365,
})

const statusRank = (item: WishlistItem) => {
  if (item.completed) return 2
  if (!canEdit.value && item.reserve) return 1
  return 0
}

const withoutReservation = (item: WishlistItem): WishlistItem => ({
  ...item,
  reserve: null,
  reserve_message: null,
  reserved_quantity: 0,
  reserved_amount: null,
})

// Free wishes first, then reserved (for guests), received ones last
const visibleItems = computed(() =>
  (items.value ?? [])
    .map((item) =>
      canEdit.value && !showReservations.value
        ? withoutReservation(item)
        : item,
    )
    .map((item, index) => ({ item, index }))
    .sort(
      (a, b) => statusRank(a.item) - statusRank(b.item) || a.index - b.index,
    )
    .map(({ item }) => item),
)

const allItems = computed(() => wishlist.value?.item ?? [])

// Who took a part of the wishes with several gifts (names for the details
// popup); not loaded for an owner keeping the surprise
const { loadShares } = useReservation()
const hideShares = computed(() => canEdit.value && !showReservations.value)
watch(
  [
    () => wishlist.value?.id,
    () => user.value?.id,
    hideShares,
    () => allItems.value.some((item) => takesShares(item)),
  ],
  ([id, , hide, any]) => {
    if (import.meta.client) {
      loadShares(id && !hide && any ? id : undefined)
    }
  },
  { immediate: true },
)
const countTagged = (tagId: string) =>
  allItems.value.filter((item) => item.tag?.includes(tagId)).length
const categoryCounts = computed(() =>
  categories.value.map((category) =>
    category.id ? countTagged(category.id) : allItems.value.length,
  ),
)
const reservedCount = computed(
  () => allItems.value.filter((item) => item.reserve && !item.completed).length,
)
const colorIndex = (item: WishlistItem) =>
  Math.max(
    visibleItems.value.findIndex((visible) => visible.id === item.id),
    0,
  )

const selectedCategoryIndex = computed(() =>
  Math.max(
    categories.value.findIndex((category) => category.id === categoryId.value),
    0,
  ),
)

const onSelectCategory = (index: number) => {
  const category = categories.value[index]
  selectCategory(category?.id)
  router.replace({
    query: { ...route.query, tag: category?.id ? category.name : undefined },
  })
}

const applyTagFromQuery = () => {
  const tagName = route.query.tag
  if (typeof tagName === 'string') {
    selectCategory(
      categories.value.find((category) => category.name === tagName)?.id,
    )
  }
}

onMounted(async () => {
  // A list cached from an earlier visit shows at once and is then refreshed
  // in the background, so changes made elsewhere (e.g. renamed tags) show up
  const cached = Boolean(wishlist.value)
  notFound.value = !(await getWishlist())
  if (cached) {
    getWishlist(true, true)
  }
  loaded.value = true
  applyTagFromQuery()
})

// Share
const shareUrl = computed(() => {
  const origin = useRequestURL().origin
  return `${origin}/${wishlist.value?.slug || wishlist.value?.id}`
})
const share = async () => {
  if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) {
    try {
      await navigator.share({
        title: wishlist.value?.name ?? '',
        url: shareUrl.value,
      })
      return
    } catch {
      /* cancelled, fall back to copying */
    }
  }
  try {
    await navigator.clipboard.writeText(shareUrl.value)
    toast.success(t('share.copied'))
  } catch {
    toast.show(shareUrl.value, { timeout: 10000 })
  }
}

// Item details live in the URL (?item=<id>) so they can be shared and the
// back button closes them instead of leaving the list
const detailsItem = computed(() => {
  const id = route.query.item
  return typeof id === 'string'
    ? visibleItems.value.find((item) => item.id === id)
    : undefined
})
let detailsPushed = false
const openDetails = (item: WishlistItem) => {
  detailsPushed = true
  router.push({ query: { ...route.query, item: item.id } })
}
const closeDetails = () => {
  if (!route.query.item) {
    return
  }
  if (detailsPushed) {
    detailsPushed = false
    router.back()
  } else {
    router.replace({ query: { ...route.query, item: undefined } })
  }
}

// Wishlist edit
const editOpen = ref(false)

const submitEdit = async (item: Partial<Wishlist>) => {
  if (wishlist.value) {
    const ok = await addWishlist({
      ...item,
      id: wishlist.value.id,
    })
    if (!ok) {
      return
    }
    wishlist.value = {
      ...wishlist.value,
      ...item,
    }
    toast.success(t('toast.saved'))
  }
  editOpen.value = false
}

// Item edit
const itemEditOpen = ref(false)
const itemToEdit = ref<WishlistItem | undefined>()

const openItemEdit = (item?: WishlistItem) => {
  closeDetails()
  itemEditOpen.value = true
  itemToEdit.value = item ? items.value.find((i) => i.id === item.id) : item
}
const closeItemEdit = () => {
  itemEditOpen.value = false
  itemToEdit.value = undefined
}
const submitItemEdit = async (item: Partial<WishlistItem>) => {
  const ok = await addItem({
    id: itemToEdit.value?.id,
    ...item,
  })
  if (ok) {
    toast.success(t(itemToEdit.value ? 'toast.saved' : 'toast.itemAdded'))
    closeItemEdit()
  }
}

const confirmRemoveItem = async (item: WishlistItem) => {
  closeDetails()
  if (
    await confirm({
      title: t('confirm.removeTitle', { name: item.name ?? '' }),
      message: t('confirm.removeText'),
      confirmLabel: t('global.remove'),
      danger: true,
    })
  ) {
    if (await removeItem(item.id)) {
      toast.success(t('toast.removed'))
    }
  }
}

const toggleCompleted = async (item: WishlistItem, completed: boolean) => {
  const source = items.value.find((i) => i.id === item.id) ?? item
  if (await processItemCompletion(source, completed)) {
    toast.success(t(completed ? 'toast.completed' : 'toast.uncompleted'))
  }
}

// Reservation
const itemToReserve = ref<WishlistItem | undefined>()
const reserving = ref(false)
// The page may be old: the dialog reads the wish again first and says so
// when it was taken meanwhile (reserveGone) or changed (reserveChanged)
const reserveChecking = ref(false)
const reserveGone = ref(false)
const reserveChanged = ref(false)
const {
  checkReservation,
  sync: syncReservations,
  reloadShares,
} = useReservation()

const recheckReserveItem = async (item: WishlistItem) => {
  const fresh = await refreshReservationItem(item)
  if (!fresh || itemToReserve.value?.id !== item.id) {
    return undefined
  }
  itemToReserve.value = fresh
  reserveGone.value = !canStillReserve(fresh, checkReservation(fresh.id))
  return fresh
}

const processItemReservation = async (item: WishlistItem, add?: boolean) => {
  const source = items.value.find((i) => i.id === item.id) ?? item
  if (add) {
    closeDetails()
    reserveGone.value = false
    reserveChanged.value = false
    itemToReserve.value = source
    reserveChecking.value = true
    await recheckReserveItem(source)
    reserveChecking.value = false
    return
  }
  if (
    !canEdit.value ||
    (await confirm({
      title: t('confirm.unreserveTitle', { name: item.name ?? '' }),
      confirmLabel: t('global.unreserve'),
    }))
  ) {
    if (await removeItemReservation(source)) {
      toast.success(t('toast.unreserved'))
    } else {
      // Already cancelled elsewhere, or changed: show how it is now
      await refreshReservationItem(source)
    }
  }
}

// Full-screen "done" step after reserving
const reservedItem = ref<WishlistItem | undefined>()
const confirmReservation = async (data: {
  reserve_message?: string
  quantity?: number
  amount?: number
}) => {
  const item = itemToReserve.value
  if (!item) {
    return
  }
  reserving.value = true
  const ok = await addItemReservation(item, data, true)
  if (ok) {
    reserving.value = false
    itemToReserve.value = undefined
    reservedItem.value = item
    return
  }
  // Taken or changed meanwhile: the dialog shows the wish as it is now
  const fresh = await recheckReserveItem(item)
  reserving.value = false
  if (!fresh) {
    toast.error(t('errors.save'))
  } else if (!reserveGone.value) {
    reserveChanged.value = true
  }
}

// Back to a tab left open for a while: read the list again, so nobody acts
// on what others changed meanwhile
let hiddenAt = 0
const onVisibility = () => {
  if (document.visibilityState === 'hidden') {
    hiddenAt = Date.now()
  } else if (hiddenAt && Date.now() - hiddenAt > 30_000) {
    hiddenAt = 0
    getWishlist(true, true)
    syncReservations()
    reloadShares()
  }
}
onMounted(() => document.addEventListener('visibilitychange', onVisibility))
onBeforeUnmount(() =>
  document.removeEventListener('visibilitychange', onVisibility),
)

// The details popup shows the wish as it is now
watch(
  () => route.query.item,
  (id) => {
    const item =
      typeof id === 'string' && !hideShares.value
        ? items.value.find((i) => i.id === id)
        : undefined
    if (import.meta.client && item && !item.completed) {
      refreshReservationItem(item)
    }
  },
)

const cancelJustReserved = async () => {
  const item = reservedItem.value
  reservedItem.value = undefined
  if (item && (await removeItemReservation(item))) {
    toast.success(t('toast.unreserved'))
  }
}

// Sorting
const sortingMode = ref(false)
const sortingEl = ref<HTMLElement | null>(null)
const sortingItems = ref<WishlistItem[]>([])

const startSorting = () => {
  closeDetails()
  selectCategory(undefined)
  sortingItems.value = [...(items.value ?? [])]
  sortingMode.value = true
  if (sortingItems.value.length) {
    nextTick(() => {
      useSortable(sortingEl, sortingItems, {
        ghostClass: 'opacity-50',
        chosenClass: '',
        animation: 300,
        // Long-press to drag on touch screens, so scrolling still works
        delay: 200,
        delayOnTouchOnly: true,
      })
    })
  }
}
const finishSorting = async (save: boolean) => {
  if (save) {
    await sortItems(sortingItems.value)
  }
  nextTick(() => {
    sortingMode.value = false
    sortingItems.value = []
  })
}

watch(items, () => {
  if (sortingMode.value) {
    sortingItems.value = [...(items.value ?? [])]
  }
})

const ownerMenu = computed(() =>
  [
    {
      label: t('wishlist.edit'),
      icon: 'ic:outline-edit',
      hidden: !isListOwner.value,
      handler: () => {
        editOpen.value = true
      },
    },
    {
      label: t('members.title'),
      icon: 'ic:outline-group',
      handler: () => {
        membersOpen.value = true
      },
    },
    {
      label: t(
        showReservations.value
          ? 'wishlist.hideReservations'
          : 'wishlist.showReservations',
      ),
      icon: showReservations.value
        ? 'ic:outline-visibility-off'
        : 'ic:outline-visibility',
      handler: () => {
        showReservations.value = !showReservations.value
      },
    },
    {
      label: t('global.sort'),
      icon: 'ic:baseline-swap-vert',
      hidden: items.value.length < 2,
      handler: () => startSorting(),
    },
  ].filter((menuItem) => !menuItem.hidden),
)

// Meta
const seoTitle = computed(
  () => wishlist.value?.name ?? seoWishlist.value?.name ?? t('wishlist.title'),
)
const seoCount = computed(
  () => (wishlist.value?.item ?? seoWishlist.value?.item ?? []).length,
)
const seoDescription = computed(() =>
  t(`wishlist.count.${pluralIndex(seoCount.value)}`, { count: seoCount.value }),
)
const seoImage = computed(
  () =>
    (wishlist.value?.item ?? seoWishlist.value?.item ?? []).find(
      (item) => item.picture?.[0],
    )?.picture?.[0],
)
useSeoMeta({
  title: seoTitle,
  description: seoDescription,
  ogTitle: seoTitle,
  ogDescription: seoDescription,
  ogImage: seoImage,
  twitterCard: 'summary_large_image',
})

definePageMeta({
  keepalive: true,
  key(route) {
    return route.path
  },
})
</script>
<template>
  <div>
    <NotFound v-if="notFound" />
    <div v-else-if="!loaded && !wishlist">
      <NuxtLink
        v-if="user"
        :to="backLink.to"
        class="inline-flex items-center gap-1.5 mb-4 font-bold hover:text-accent"
      >
        <Icon name="ic:round-arrow-back" size="20" />
        {{ $t(backLink.label) }}
      </NuxtLink>
      <WishlistHeroSkeleton />
      <!-- Tag tabs: the real row is pt-1 pb-2 around 44px chips -->
      <div
        class="flex gap-2 pt-1 pb-2 mb-6 md:mb-8 overflow-hidden animate-pulse"
        aria-hidden="true"
      >
        <span
          v-for="(width, index) in ['w-20', 'w-28', 'w-24', 'w-20', 'w-16']"
          :key="index"
          :class="[
            'h-11 shrink-0 rounded-[12px] bg-paper/60 border-2 border-ink/15',
            width,
          ]"
        />
      </div>
      <div
        class="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] sm:gap-7"
      >
        <WishlistItemSkeleton />
      </div>
    </div>
    <WishlistLayout v-else-if="wishlist" :loading="loading && loaded">
      <template #hero>
        <!-- Any signed-in visitor: known from the session, so it's there
             during loading too and the header doesn't jump -->
        <NuxtLink
          v-if="user"
          :to="backLink.to"
          class="inline-flex items-center gap-1.5 mb-4 font-bold hover:text-accent"
        >
          <Icon name="ic:round-arrow-back" size="20" />
          {{ $t(backLink.label) }}
        </NuxtLink>
        <section
          :class="[
            'relative mb-8 md:mb-10 p-5 sm:p-7 md:p-10 bg-sun border-2 border-ink',
            'rounded-[26px] md:rounded-[30px] shadow-pop-lg',
          ]"
        >
          <div class="flex flex-col md:flex-row md:items-end gap-5 md:gap-8">
            <div class="flex items-start gap-4 min-w-0 flex-1">
              <span
                v-if="!canEdit"
                :class="[
                  'hidden sm:flex items-center justify-center w-16 h-16 shrink-0',
                  'bg-pink border-2 border-ink rounded-full shadow-pop-sm',
                  'font-display font-bold text-2xl',
                ]"
                aria-hidden="true"
              >
                {{
                  (ownerName || wishlist.name || '?')
                    .trim()
                    .charAt(0)
                    .toUpperCase()
                }}
              </span>
              <div class="min-w-0">
                <p
                  v-if="canEdit && !isListOwner"
                  class="inline-flex items-center gap-1.5 font-bold text-ink-soft"
                >
                  <Icon name="ic:outline-group" size="18" />
                  {{ $t('members.sharedKicker') }}
                </p>
                <p v-if="!canEdit" class="font-bold text-ink-soft">
                  {{ $t('wishlist.guestKicker') }}
                  <template v-if="ownerName">· {{ ownerName }}</template>
                </p>
                <h1
                  class="font-display font-bold text-[28px]/9 md:text-[40px]/12 break-words"
                >
                  {{ wishlist.name }}
                </h1>
                <div class="flex flex-wrap items-center gap-2 mt-3">
                  <template v-if="canEdit">
                    <span class="font-bold">
                      {{
                        $t(`wishlist.count.${pluralIndex(allItems.length)}`, {
                          count: allItems.length,
                        })
                      }}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span class="inline-flex items-center gap-1 font-bold">
                      <Icon
                        :name="
                          wishlist.public
                            ? 'ic:outline-public'
                            : 'ic:outline-lock'
                        "
                        size="18"
                      />
                      {{
                        $t(
                          wishlist.public
                            ? 'wishlist.publicLink'
                            : 'wishlist.private',
                        )
                      }}
                    </span>
                  </template>
                  <template v-else>
                    <span class="badge bg-paper text-sm">
                      {{
                        $t(`wishlist.count.${pluralIndex(allItems.length)}`, {
                          count: allItems.length,
                        })
                      }}
                    </span>
                    <span
                      v-if="reservedCount"
                      class="badge bg-ink text-paper text-sm"
                    >
                      {{
                        $t(
                          `wishlist.reservedCount.${pluralIndex(reservedCount)}`,
                          { count: reservedCount },
                        )
                      }}
                    </span>
                  </template>
                </div>
              </div>
            </div>
            <div
              v-if="!sortingMode"
              class="flex flex-wrap items-center gap-2 sm:gap-3"
            >
              <Action
                v-if="showProfileButton"
                button
                secondary
                icon="ic:outline-badge"
                class="max-sm:flex-1"
                @click="profileOpen = true"
              >
                {{ $t('profile.guest.button') }}
              </Action>
              <Action
                v-if="canSave"
                button
                secondary
                :icon="
                  listSaved ? 'ic:round-bookmark' : 'ic:round-bookmark-border'
                "
                :disabled="savedLoading"
                :aria-pressed="listSaved"
                class="max-sm:flex-1"
                @click="toggleSaved()"
              >
                {{ $t(listSaved ? 'saved.saved' : 'saved.save') }}
              </Action>
              <Action
                v-if="wishlist.public || canEdit"
                button
                secondary
                icon="ic:outline-share"
                class="max-sm:flex-1"
                @click="share()"
              >
                {{ $t('share.button') }}
              </Action>
              <template v-if="canEdit">
                <Action
                  button
                  icon="ic:round-plus"
                  class="max-sm:flex-1"
                  @click="openItemEdit()"
                >
                  {{ $t('item.addShort') }}
                </Action>
                <ActionMenu :items="ownerMenu" large />
              </template>
            </div>
          </div>
        </section>
      </template>
      <SortingBar
        v-if="sortingMode"
        @done="finishSorting(true)"
        @cancel="finishSorting(false)"
      />
      <div v-if="categories.length > 1 && !sortingMode" class="mb-6 md:mb-8">
        <Tabs
          :names="categories.map((c) => c.name)"
          :counts="categoryCounts"
          :selected="selectedCategoryIndex"
          @click="onSelectCategory($event)"
        />
      </div>
      <ul
        v-if="sortingMode"
        ref="sortingEl"
        :class="[
          'grid grid-cols-3 sm:grid-cols-[repeat(auto-fill,minmax(9rem,1fr))]',
          'gap-3 md:gap-4 select-none',
        ]"
      >
        <li
          v-for="(item, index) in sortingItems"
          :key="item.id"
          :class="[
            'relative aspect-square border-2 border-ink rounded-[18px] shadow-pop-sm overflow-hidden cursor-grab',
            'transition-opacity duration-300',
            itemColor(index),
          ]"
        >
          <ItemPicture
            :picture="item.picture"
            :remove-background="item.picture_remove_background"
            :name="item.name"
            :seed="item.id"
            pad-class="p-2 pb-8"
            :width="240"
            icon-class="w-1/2 max-w-[56px] h-auto -mt-4"
          />
          <span
            class="absolute inset-x-0 bottom-0 px-2 py-1 bg-paper border-t-2 border-ink text-xs font-bold truncate"
          >
            {{ item.name }}
          </span>
        </li>
      </ul>
      <EmptyState
        v-else-if="!items.length"
        :title="$t(canEdit ? 'empty.items.title' : 'empty.items.guestTitle')"
        :text="$t(canEdit ? 'empty.items.text' : 'empty.items.guestText')"
        :action-label="canEdit ? $t('empty.items.action') : undefined"
        @action="openItemEdit()"
      />
      <div
        v-else
        class="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] sm:gap-7"
      >
        <WishlistItemTile
          v-for="(item, index) in visibleItems"
          :key="item.id"
          :item="item"
          :index="index"
          :actions="canEdit"
          :preload="index < 2"
          :eager="index < 4"
          @details="openDetails(item)"
          @edit="openItemEdit(item)"
          @remove="confirmRemoveItem(item)"
          @complete="toggleCompleted(item, $event)"
          @reserve="processItemReservation(item, $event)"
        />
      </div>
      <ClientOnly>
        <section
          v-if="!user && loaded"
          :class="[
            'mt-14 md:mt-20 p-6 md:p-10 bg-mint border-2 border-ink rounded-[26px] md:rounded-[30px]',
            'shadow-pop-lg flex flex-col md:flex-row md:items-center gap-5 md:gap-8',
          ]"
        >
          <div class="flex-1">
            <p class="font-display font-bold text-2xl/8 md:text-[32px]/10">
              {{ $t('cta.title') }}
            </p>
            <p class="mt-2 text-ink-soft font-medium">{{ $t('cta.text') }}</p>
          </div>
          <LoginButton class="w-full md:w-auto" />
        </section>
      </ClientOnly>
      <WishlistItemModal
        v-if="detailsItem"
        :item="detailsItem"
        :index="colorIndex(detailsItem)"
        :open="Boolean(detailsItem)"
        :actions="canEdit"
        :hide-shares="hideShares"
        @close="closeDetails()"
        @edit="openItemEdit(detailsItem)"
        @reserve="processItemReservation(detailsItem, $event)"
      />
      <Modal
        :title="itemToEdit ? 'item.editTitle' : 'item.addTitle'"
        :open="itemEditOpen"
        wide
        @close="closeItemEdit()"
      >
        <WishlistItemForm
          :item="itemToEdit"
          :index="itemToEdit ? colorIndex(itemToEdit) : visibleItems.length"
          :submitting="loading"
          @submitted="submitItemEdit($event)"
          @cancel="closeItemEdit()"
        />
      </Modal>
      <Modal
        title="wishlist.edit"
        :open="Boolean(wishlist) && editOpen"
        @close="editOpen = false"
      >
        <WishlistForm
          :wishlist="wishlist"
          :submitting="loading"
          @submitted="submitEdit($event)"
        />
      </Modal>
      <Modal
        :title="
          ownerName
            ? $t('profile.guest.title', { name: ownerName })
            : $t('profile.guest.titleNoName')
        "
        :open="profileOpen && Boolean(listOwner?.card)"
        @close="profileOpen = false"
      >
        <ProfileView v-if="listOwner?.card" :card="listOwner.card" />
      </Modal>
      <Modal
        title="members.title"
        :open="membersOpen && Boolean(wishlist?.id)"
        @close="membersOpen = false"
      >
        <WishlistMembers
          v-if="wishlist?.id"
          :wishlist="wishlist.id"
          @left="onLeft()"
        />
      </Modal>
      <WishlistItemReserveDialog
        :item="itemToReserve"
        :index="itemToReserve ? colorIndex(itemToReserve) : 0"
        :loading="reserving"
        :checking="reserveChecking"
        :gone="reserveGone"
        :changed="reserveChanged"
        @close="itemToReserve = undefined"
        @confirm="confirmReservation($event)"
      />
      <WishlistItemReserved
        :item="reservedItem"
        @close="reservedItem = undefined"
        @cancel="cancelJustReserved()"
      />
    </WishlistLayout>
  </div>
</template>
