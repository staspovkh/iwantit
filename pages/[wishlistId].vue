<script setup lang="ts">
import type { Wishlist, WishlistItem } from '~/types/entities'

const route = useRoute<'wishlistId'>()
const router = useRouter()
const wishlistId = String(route.params.wishlistId)

const { t } = useI18n()
const toast = useToast()
const { confirm } = useConfirm()
const { user, guestId, login } = useUser()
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
  notFound.value = !(await getWishlist())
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
    toast.success(
      t(user.value ? 'toast.reservedUser' : 'toast.reservedGuest'),
      user.value
        ? {}
        : {
          timeout: 10000,
          action: { label: t('account.login'), handler: () => login() },
        },
    )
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
      <div class="h-8 w-56 mx-auto mb-10 rounded bg-white/70 animate-pulse" />
      <div
        :class="[
          'grid grid-cols-2 gap-x-3',
          'gap-y-8 sm:grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] md:gap-x-4',
        ]"
      >
        <TileSkeleton />
      </div>
    </div>
    <WishlistLayout
      v-else-if="wishlist"
      :title="wishlist.name"
      :loading="loading && loaded"
    >
      <template #meta>
        <span
          v-if="isOwner"
          :class="[
            'inline-flex items-center gap-1 px-2 py-0.5',
            'rounded-full bg-white text-xs font-semibold',
          ]"
        >
          <Icon
            :name="wishlist.public ? 'ic:outline-public' : 'ic:outline-lock'"
            size="14"
          />
          {{ $t(wishlist.public ? 'wishlist.public' : 'wishlist.private') }}
        </span>
        <Action
          v-if="wishlist.public || isOwner"
          class="text-sm font-semibold"
          icon="ic:outline-share"
          @click="share()"
        >
          {{ $t('share.button') }}
        </Action>
      </template>
      <template v-if="isOwner && !sortingMode" #actions>
        <ToolbarAction
          icon="ic:outline-edit"
          :label="$t('wishlist.edit')"
          @click="editOpen = true"
        />
        <ToolbarAction
          :icon="
            showReservations
              ? 'ic:outline-visibility'
              : 'ic:outline-visibility-off'
          "
          :label="
            $t(
              showReservations
                ? 'wishlist.hideReservations'
                : 'wishlist.showReservations',
            )
          "
          @click="showReservations = !showReservations"
        />
        <ToolbarAction
          v-if="items.length > 1"
          icon="ic:baseline-swap-vert"
          :label="$t('global.sort')"
          @click="startSorting()"
        />
        <Action button small icon="ic:outline-plus" @click="openItemEdit()">
          {{ $t('item.add') }}
        </Action>
      </template>
      <SortingBar
        v-if="sortingMode"
        @done="finishSorting(true)"
        @cancel="finishSorting(false)"
      />
      <div
        v-if="categories.length > 1 && !sortingMode"
        class="flex justify-center mb-8"
      >
        <Tabs
          :names="categories.map((c) => c.name)"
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
          v-for="item in sortingItems"
          :key="item.id"
          :class="[
            'relative aspect-square border rounded-2xl shadow-md overflow-hidden cursor-grab bg-white',
            'transition-opacity duration-300',
          ]"
        >
          <Image
            class="w-full h-full object-cover"
            :src="item.picture?.[0]"
            alt=""
          />
          <span
            class="absolute inset-x-0 bottom-0 px-2 py-1 bg-white/90 text-xs truncate"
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
        :class="[
          'grid grid-cols-2 gap-x-3 gap-y-8 md:gap-x-4 md:gap-y-10',
          'sm:grid-cols-[repeat(auto-fill,minmax(15rem,1fr))]',
        ]"
      >
        <WishlistItemTile
          v-for="(item, index) in visibleItems"
          :key="item.id"
          :item="item"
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
          class="max-w-xl mx-auto mt-16 tile p-6 text-center"
        >
          <p class="font-serif font-bold text-lg">{{ $t('cta.title') }}</p>
          <p class="mt-2 text-sm text-black/60">{{ $t('cta.text') }}</p>
          <LoginButton class="mx-auto mt-5 w-fit" />
        </section>
      </ClientOnly>
      <WishlistItemModal
        v-if="detailsItem"
        :item="detailsItem"
        :open="Boolean(detailsItem)"
        :actions="isOwner"
        @close="closeDetails()"
        @edit="openItemEdit(detailsItem)"
        @reserve="processItemReservation(detailsItem, $event)"
      />
      <Modal
        :title="itemToEdit ? 'item.editTitle' : 'item.addTitle'"
        :open="itemEditOpen"
        medium
        @close="closeItemEdit()"
      >
        <WishlistItemForm
          :item="itemToEdit"
          :submitting="loading"
          @submitted="submitItemEdit($event)"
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
        :loading="reserving"
        @close="itemToReserve = undefined"
        @confirm="confirmReservation($event)"
      />
    </WishlistLayout>
  </div>
</template>
