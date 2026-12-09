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

const countLabel = (wishlist: WishlistWithItems) => {
  const count = wishlist.item?.length ?? 0
  return t(`wishlist.count.${pluralIndex(count)}`, { count })
}
const listPath = (wishlist: Wishlist) => `/${wishlist.slug || wishlist.id}`
const firstName = computed(() => user.value?.name?.trim().split(/\s+/)[0] ?? '')

const share = async (wishlist: Wishlist) => {
  const url = `${useRequestURL().origin}${listPath(wishlist)}`
  try {
    await navigator.clipboard.writeText(url)
    toast.success(t('share.copied'))
  } catch {
    toast.show(url, { timeout: 10000 })
  }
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
        draggable: 'article',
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
    <WishlistLayout v-if="user" :loading="loading && loaded">
      <template #hero>
        <div
          class="flex flex-wrap items-end justify-between gap-4 mb-8 md:mb-10"
        >
          <div>
            <p v-if="firstName" class="font-bold text-ink-soft text-lg">
              {{ $t('account.hello', { name: firstName }) }}
            </p>
            <h1
              class="font-display font-bold text-[32px]/10 md:text-[44px]/[3.25rem]"
            >
              {{ $t('account.wishlists.title') }}
            </h1>
          </div>
          <div v-if="!sortingMode && wishlists.length" class="flex gap-2">
            <ToolbarAction
              v-if="wishlists.length > 1"
              icon="ic:baseline-swap-vert"
              :label="$t('global.sort')"
              @click="startSorting()"
            />
            <Action button icon="ic:round-plus" @click="openModal()">
              {{ $t('wishlist.addShort') }}
            </Action>
          </div>
        </div>
      </template>
      <SortingBar
        v-if="sortingMode"
        @done="finishSorting(true)"
        @cancel="finishSorting(false)"
      />
      <div
        v-if="!loaded && !wishlists.length"
        class="grid gap-5 sm:grid-cols-[repeat(auto-fill,minmax(320px,1fr))] sm:gap-7"
      >
        <div
          v-for="index in 3"
          :key="index"
          class="h-[210px] rounded-[24px] bg-white/60 border-2 border-ink/15 animate-pulse"
        />
      </div>
      <EmptyState
        v-else-if="!wishlists.length"
        icon="ic:outline-playlist-add"
        :title="$t('empty.lists.title')"
        :text="$t('empty.lists.text')"
        :action-label="$t('empty.lists.action')"
        @action="openModal()"
      />
      <div
        v-else
        id="grid"
        class="grid gap-5 sm:grid-cols-[repeat(auto-fill,minmax(320px,1fr))] sm:gap-7"
      >
        <article
          v-for="wishlist in (sortingMode
            ? sortingItems
            : wishlists) as WishlistWithItems[]"
          :key="wishlist.id"
          :class="[
            'card p-4 flex flex-col',
            { 'cursor-grab select-none': sortingMode },
          ]"
        >
          <NuxtLink
            :to="sortingMode ? undefined : listPath(wishlist)"
            class="grid grid-cols-4 gap-2"
            tabindex="-1"
            aria-hidden="true"
          >
            <span
              v-for="cell in 4"
              :key="cell"
              :class="[
                'block aspect-square p-1.5 border-2 border-ink rounded-[12px]',
                itemColor(cell - 1),
              ]"
            >
              <Image
                v-if="wishlist.item?.[cell - 1]?.picture?.[0]"
                class="w-full h-full bg-white border-2 border-ink rounded-[7px]"
                :src="wishlist.item[cell - 1]!.picture![0]"
                alt=""
              />
            </span>
          </NuxtLink>
          <NuxtLink
            :to="sortingMode ? undefined : listPath(wishlist)"
            class="mt-4 font-display font-bold text-xl/7 break-words hover:text-primary"
          >
            {{ wishlist.name }}
          </NuxtLink>
          <div class="flex flex-wrap items-center gap-2 mt-2">
            <span class="font-semibold text-ink-muted">{{
              countLabel(wishlist)
            }}</span>
            <span
              :class="['badge', wishlist.public ? 'bg-mint' : 'bg-bg-deep']"
            >
              <Icon
                :name="
                  wishlist.public ? 'ic:outline-public' : 'ic:outline-lock'
                "
                size="14"
              />
              {{ $t(wishlist.public ? 'wishlist.public' : 'wishlist.private') }}
            </span>
          </div>
          <div v-if="!sortingMode" class="flex items-center gap-2 mt-auto pt-5">
            <Action
              v-if="wishlist.public"
              button
              secondary
              small
              icon="ic:outline-share"
              class="flex-1"
              @click="share(wishlist)"
            >
              {{ $t('share.button') }}
            </Action>
            <Action
              v-else
              button
              secondary
              small
              class="flex-1"
              :to="listPath(wishlist)"
            >
              {{ $t('wishlist.open') }}
            </Action>
            <ActionMenu :items="menuItems(wishlist)" />
          </div>
        </article>
        <button
          v-if="!sortingMode"
          type="button"
          :class="[
            'min-h-[210px] flex flex-col items-center justify-center gap-3 p-6 cursor-pointer',
            'border-2 border-dashed border-ink rounded-[24px] font-bold text-lg',
            'hover:bg-white/60 transition-colors',
          ]"
          @click="openModal()"
        >
          <span
            class="flex items-center justify-center w-12 h-12 bg-sun border-2 border-ink rounded-[14px] shadow-pop-sm"
          >
            <Icon name="ic:round-plus" size="26" />
          </span>
          {{ $t('wishlist.addAnother') }}
        </button>
      </div>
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
        :class="[
          'mt-14 md:mt-20 p-6 md:p-8 bg-lavender border-2 border-ink',
          'rounded-[26px] shadow-pop flex flex-col md:flex-row md:items-center gap-5',
        ]"
      >
        <div class="flex-1">
          <p class="font-display font-bold text-xl">
            {{ $t('bookmarklet.title') }}
          </p>
          <p class="mt-2 text-ink-soft font-medium">
            {{ $t('bookmarklet.hint') }}
          </p>
        </div>
        <a
          class="btn-primary cursor-grab shrink-0"
          :href="bookmarklet"
          @click.prevent
        >
          <Icon name="ic:outline-bookmark-add" size="20" />
          {{ $t('bookmarklet.button') }}
        </a>
      </section>
    </WishlistLayout>
  </div>
</template>
