<script setup lang="ts">
import type { Wishlist, WishlistItem } from '~/types/entities'

const route = useRoute<'wishlistId'>()
const router = useRouter()
const wishlistId = String(route.params.wishlistId)

const { t } = useI18n()
const toast = useToast()
const { confirm } = useConfirm()
const { user, guestId } = useUser()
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
  processItemCompletion,
  sortItems,
  selectCategory,
  categoryId,
} = useWishlist(wishlistId)
const { loading: wishlistsLoading, addWishlist } = useWishlists()

const loading = computed(() => wishlistLoading.value || wishlistsLoading.value)
const loaded = ref(false)
const notFound = ref(false)

// Server-side fetch only for link previews in messengers (og:* tags);
// the page itself loads the list on the client as before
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

const isOwner = computed(() => {
  return Boolean(user.value) && wishlist.value?.user === user.value?.id
})

// Owners don't see reservations unless they ask to, to keep the surprise
const showReservations = useCookie<boolean>('showReservations', {
  default: () => false,
  maxAge: 60 * 60 * 24 * 365,
})

const statusRank = (item: WishlistItem) => {
  if (item.completed) return 2
  if (!isOwner.value && item.reserve) return 1
  return 0
}

// Free wishes first, then reserved (for guests), received ones last
const visibleItems = computed(() =>
  (items.value ?? [])
    .map((item) =>
      isOwner.value && !showReservations.value
        ? { ...item, reserve: null, reserve_message: null }
        : item,
    )
    .map((item, index) => ({ item, index }))
    .sort(
      (a, b) => statusRank(a.item) - statusRank(b.item) || a.index - b.index,
    )
    .map(({ item }) => item),
)

const allItems = computed(() => wishlist.value?.item ?? [])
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

const processItemReservation = async (item: WishlistItem, add?: boolean) => {
  const source = items.value.find((i) => i.id === item.id) ?? item
  if (add) {
    closeDetails()
    itemToReserve.value = source
    return
  }
  if (
    !isOwner.value ||
    (await confirm({
      title: t('confirm.unreserveTitle', { name: item.name ?? '' }),
      confirmLabel: t('global.unreserve'),
    }))
  ) {
    if (await removeItemReservation(source)) {
      toast.success(t('toast.unreserved'))
    }
  }
}

// Full-screen "done" step after reserving
const reservedItem = ref<WishlistItem | undefined>()
const confirmReservation = async (data: { reserve_message?: string }) => {
  const item = itemToReserve.value
  if (!item) {
    return
  }
  reserving.value = true
  const ok = await addItemReservation(item, {
    reserve: user.value?.id ?? guestId.value,
    ...data,
  })
  reserving.value = false
  if (ok) {
    itemToReserve.value = undefined
    reservedItem.value = item
  }
}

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
      handler: () => {
        editOpen.value = true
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
      <div
        class="h-[180px] md:h-[220px] mb-8 rounded-[30px] bg-white/60 border-2 border-ink/15 animate-pulse"
      />
      <div
        class="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] sm:gap-7"
      >
        <TileSkeleton />
      </div>
    </div>
    <WishlistLayout v-else-if="wishlist" :loading="loading && loaded">
      <template #hero>
        <NuxtLink
          v-if="isOwner"
          to="/account"
          class="inline-flex items-center gap-1.5 mb-4 font-bold hover:text-primary"
        >
          <Icon name="ic:round-arrow-back" size="20" />
          {{ $t('nav.wishlists') }}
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
                v-if="!isOwner"
                :class="[
                  'hidden sm:flex items-center justify-center w-16 h-16 shrink-0',
                  'bg-pink border-2 border-ink rounded-full shadow-pop-sm',
                  'font-display font-bold text-2xl',
                ]"
                aria-hidden="true"
              >
                {{ (wishlist.name || '?').trim().charAt(0).toUpperCase() }}
              </span>
              <div class="min-w-0">
                <p v-if="!isOwner" class="font-bold text-ink-soft">
                  {{ $t('wishlist.guestKicker') }}
                </p>
                <h1
                  class="font-display font-bold text-[28px]/9 md:text-[40px]/12 break-words"
                >
                  {{ wishlist.name }}
                </h1>
                <div class="flex flex-wrap items-center gap-2 mt-3">
                  <template v-if="isOwner">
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
                    <span class="badge bg-white text-sm">
                      {{
                        $t(`wishlist.count.${pluralIndex(allItems.length)}`, {
                          count: allItems.length,
                        })
                      }}
                    </span>
                    <span
                      v-if="reservedCount"
                      class="badge bg-ink text-white text-sm"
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
                v-if="wishlist.public || isOwner"
                button
                secondary
                icon="ic:outline-share"
                class="max-sm:flex-1"
                @click="share()"
              >
                {{ $t('share.button') }}
              </Action>
              <template v-if="isOwner">
                <Action
                  button
                  icon="ic:round-plus"
                  class="max-sm:flex-1"
                  @click="openItemEdit()"
                >
                  {{ $t('item.addShort') }}
                </Action>
                <ActionMenu :items="ownerMenu" />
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
          <Image class="w-full h-full" :src="item.picture?.[0]" alt="" />
          <span
            class="absolute inset-x-0 bottom-0 px-2 py-1 bg-white border-t-2 border-ink text-xs font-bold truncate"
          >
            {{ item.name }}
          </span>
        </li>
      </ul>
      <EmptyState
        v-else-if="!items.length"
        :title="$t(isOwner ? 'empty.items.title' : 'empty.items.guestTitle')"
        :text="$t(isOwner ? 'empty.items.text' : 'empty.items.guestText')"
        :action-label="isOwner ? $t('empty.items.action') : undefined"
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
          :actions="isOwner"
          :preload="!index"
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
        :actions="isOwner"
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
      <WishlistItemReserveDialog
        :item="itemToReserve"
        :index="itemToReserve ? colorIndex(itemToReserve) : 0"
        :loading="reserving"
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
