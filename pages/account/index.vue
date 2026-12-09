<script setup lang="ts">
import type { ActionMenuItem } from '~/types'
import type { Wishlist, WishlistItem } from '~/types/entities'

type WishlistWithItems = Wishlist & { item?: WishlistItem[] }

const { t } = useI18n()
const toast = useToast()
const { confirm } = useConfirm()
const { user } = useUser()
const {
  loading,
  wishlists,
  getWishlists,
  addWishlist,
  removeWishlist,
  sortWishlists,
} = useWishlists()

const loaded = ref(false)
const modalOpen = ref(false)
const wishlistToEdit = ref<Wishlist | undefined>()

const openModal = (item?: Wishlist) => {
  modalOpen.value = true
  wishlistToEdit.value = item
}

const closeModal = () => {
  modalOpen.value = false
  wishlistToEdit.value = undefined
}

const submitModal = async (item: Partial<Wishlist>) => {
  const ok = await addWishlist({
    ...item,
    id: wishlistToEdit.value?.id,
  })
  if (ok) {
    toast.success(t(wishlistToEdit.value ? 'toast.saved' : 'toast.listAdded'))
    closeModal()
  }
}

const confirmRemove = async (wishlist: Wishlist) => {
  if (
    await confirm({
      title: t('confirm.removeTitle', { name: wishlist.name ?? '' }),
      message: t('confirm.removeListText'),
      confirmLabel: t('global.remove'),
      danger: true,
    })
  ) {
    if (await removeWishlist(wishlist.id)) {
      toast.success(t('toast.removed'))
    }
  }
}

const menuItems = (wishlist: Wishlist): ActionMenuItem[] => [
  {
    label: t('global.edit'),
    icon: 'ic:outline-edit',
    handler: () => openModal(wishlist),
  },
  {
    label: t('global.remove'),
    icon: 'ic:outline-delete-forever',
    danger: true,
    handler: () => confirmRemove(wishlist),
  },
]

const caption = (wishlist: WishlistWithItems) => {
  const count = wishlist.item?.length ?? 0
  return [
    t(`wishlist.count.${pluralIndex(count)}`, { count }),
    t(wishlist.public ? 'wishlist.public' : 'wishlist.private'),
  ].join(' · ')
}

const load = async () => {
  await getWishlists()
  loaded.value = true
}
watch(user, () => load())
onMounted(() => {
  load()
})

const sortingMode = ref(false)
const sortingItems = ref<Wishlist[]>([])

const startSorting = () => {
  sortingItems.value = [...(wishlists.value ?? [])]
  sortingMode.value = true
  if (sortingItems.value.length) {
    nextTick(() => {
      useSortable('#grid', sortingItems, {
        ghostClass: 'opacity-50',
        chosenClass: '',
        animation: 300,
        delay: 200,
        delayOnTouchOnly: true,
      })
    })
  }
}
const finishSorting = async (save: boolean) => {
  if (save) {
    await sortWishlists(sortingItems.value)
  }
  nextTick(() => {
    sortingMode.value = false
    sortingItems.value = []
  })
}

const bookmarklet = computed(() => getBookmarklet(useRequestURL().origin))

useSeoMeta({ title: t('account.wishlists.title') })

definePageMeta({
  keepalive: true,
})
</script>
<template>
  <div>
    <WishlistLayout
      v-if="user"
      :title="$t('account.wishlists.title')"
      :loading="loading && loaded"
    >
      <template v-if="!sortingMode && wishlists.length" #actions>
        <ToolbarAction
          icon="ic:outline-sell"
          :label="$t('nav.tags')"
          to="/account/tags"
        />
        <ToolbarAction
          v-if="wishlists.length > 1"
          icon="ic:baseline-swap-vert"
          :label="$t('global.sort')"
          @click="startSorting()"
        />
        <Action button small icon="ic:outline-plus" @click="openModal()">
          {{ $t('wishlist.add') }}
        </Action>
      </template>
      <SortingBar
        v-if="sortingMode"
        @done="finishSorting(true)"
        @cancel="finishSorting(false)"
      />
      <div
        v-if="!loaded && !wishlists.length"
        class="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] md:gap-x-4"
      >
        <TileSkeleton :count="4" />
      </div>
      <EmptyState
        v-else-if="!wishlists.length"
        icon="ic:outline-playlist-add"
        :title="$t('empty.lists.title')"
        :text="$t('empty.lists.text')"
        :action-label="$t('empty.lists.action')"
        @action="openModal()"
      />
      <template v-if="wishlists.length" #grid>
        <Tile
          v-for="wishlist in (sortingMode
            ? sortingItems
            : wishlists) as WishlistWithItems[]"
          :key="wishlist.id"
          :class="{ 'cursor-grab': sortingMode }"
          :title="wishlist.name"
          :image="wishlist.item?.[0]?.picture?.[0]"
          :link="sortingMode ? undefined : `/${wishlist.slug || wishlist.id}`"
        >
          <template v-if="!sortingMode" #actions>
            <ActionMenu :items="menuItems(wishlist)" />
          </template>
          <p class="mt-1 text-xs text-black/60">{{ caption(wishlist) }}</p>
        </Tile>
      </template>
      <Modal
        :title="wishlistToEdit ? 'wishlist.edit' : 'wishlist.addTitle'"
        :open="modalOpen"
        @close="closeModal()"
      >
        <WishlistForm
          :wishlist="wishlistToEdit"
          :submitting="loading"
          @submitted="submitModal($event)"
        />
      </Modal>
      <section
        class="max-w-xl mx-auto mt-16 p-5 rounded-xl border border-black/10 text-sm text-center"
      >
        <p class="font-bold">{{ $t('bookmarklet.title') }}</p>
        <p class="mt-2 text-black/60">{{ $t('bookmarklet.hint') }}</p>
        <a
          class="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-lg bg-black text-white cursor-grab"
          :href="bookmarklet"
          @click.prevent
        >
          <Icon name="ic:outline-bookmark-add" size="18" />
          {{ $t('bookmarklet.button') }}
        </a>
      </section>
    </WishlistLayout>
  </div>
</template>
