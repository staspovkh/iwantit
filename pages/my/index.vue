<script setup lang="ts">
import type { TileAction } from '~/components/Tile.vue'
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

// A list I co-own: someone else's, I only manage its wishes
const isShared = (wishlist: Wishlist) => wishlist.user !== user.value?.id

const confirmLeave = async (wishlist: Wishlist) => {
  if (
    await confirm({
      title: t('members.leaveTitle'),
      message: t('members.leaveText'),
      confirmLabel: t('members.leave'),
      danger: true,
    })
  ) {
    const ok = await $fetch('/api/members/remove', {
      method: 'POST',
      body: { wishlist: wishlist.id, user: user.value?.id },
    }).catch(() => ({ ok: false }))
    if (ok.ok) {
      toast.success(t('members.left'))
      getWishlists(true)
    } else {
      toast.error(t('errors.remove'))
    }
  }
}

const menuItems = (wishlist: Wishlist): ActionMenuItem[] => [
  {
    label: t('global.edit'),
    icon: 'ic:outline-edit',
    hidden: isShared(wishlist),
    handler: () => openModal(wishlist),
  },
  {
    label: t('global.remove'),
    icon: 'ic:outline-delete-forever',
    danger: true,
    hidden: isShared(wishlist),
    handler: () => confirmRemove(wishlist),
  },
  {
    label: t('members.leave'),
    icon: 'ic:round-logout',
    danger: true,
    hidden: !isShared(wishlist),
    handler: () => confirmLeave(wishlist),
  },
]

const countLabel = (wishlist: WishlistWithItems) => {
  const count = wishlist.item?.length ?? 0
  return t(`wishlist.count.${pluralIndex(count)}`, { count })
}
const listPath = (wishlist: Wishlist) => `/${wishlist.slug || wishlist.id}`
// The name friends see (from the questionnaire), else the Google one
const { name: profileName, getProfile } = useProfile()
onMounted(() => getProfile())
const firstName = computed(
  () => profileName.value || user.value?.name?.trim().split(/\s+/)[0] || '',
)

const share = async (wishlist: Wishlist) => {
  const url = `${useRequestURL().origin}${listPath(wishlist)}`
  try {
    await navigator.clipboard.writeText(url)
    toast.success(t('share.copied'))
  } catch {
    toast.show(url, { timeout: 10000 })
  }
}

// Main tile button: share a public list, open a private one
const tileAction = (wishlist: Wishlist): TileAction => {
  if (wishlist.public) {
    return {
      label: t('share.button'),
      icon: 'ic:outline-share',
      handler: () => share(wishlist),
    }
  }
  return { label: t('wishlist.open'), to: listPath(wishlist) }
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
            <!-- The greeting line keeps its height while the name loads -->
            <p class="flex items-center h-7 font-bold text-ink-soft text-lg">
              <template v-if="firstName">
                {{ $t('account.hello', { name: firstName }) }}
              </template>
              <span
                v-else-if="!loaded"
                class="h-4 w-28 rounded-full bg-bg-deep animate-pulse"
                aria-hidden="true"
              />
            </p>
            <h1
              class="font-display font-bold text-[32px]/10 md:text-[44px]/[3.25rem]"
            >
              {{ $t('account.wishlists.title') }}
            </h1>
          </div>
          <!-- Shown disabled while the lists load, so the header doesn't jump -->
          <div
            v-if="!sortingMode && (wishlists.length || !loaded)"
            class="flex gap-2"
          >
            <ToolbarAction
              v-if="wishlists.length > 1 || !loaded"
              :disabled="!loaded"
              icon="ic:baseline-swap-vert"
              :label="$t('global.sort')"
              @click="startSorting()"
            />
            <Action
              button
              icon="ic:round-plus"
              :disabled="!loaded"
              @click="openModal()"
            >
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
        <TileSkeleton media meta="badges" />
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
        <Tile
          v-for="wishlist in (sortingMode
            ? sortingItems
            : wishlists) as WishlistWithItems[]"
          :key="wishlist.id"
          :title="wishlist.name"
          :to="listPath(wishlist)"
          :static="sortingMode"
          :action="tileAction(wishlist)"
          :menu="menuItems(wishlist)"
          :class="['bg-paper', { 'cursor-grab select-none': sortingMode }]"
        >
          <template #media>
            <div class="grid grid-cols-4 gap-2 mb-4" aria-hidden="true">
              <span
                v-for="cell in 4"
                :key="cell"
                :class="[
                  'block aspect-square overflow-hidden border-2 border-ink rounded-[12px]',
                  itemColor(cell - 1),
                ]"
              >
                <ItemPicture
                  v-if="wishlist.item?.[cell - 1]"
                  :picture="wishlist.item[cell - 1]!.picture"
                  :remove-background="
                    wishlist.item[cell - 1]!.picture_remove_background
                  "
                  :name="wishlist.item[cell - 1]!.name"
                  :seed="wishlist.item[cell - 1]!.id"
                  pad-class="p-1"
                  :width="160"
                  icon-class="w-3/5 h-auto"
                />
              </span>
            </div>
          </template>
          <template #meta>
            <div class="flex flex-wrap items-center gap-2 mt-2">
              <span class="font-semibold text-ink-muted">{{
                countLabel(wishlist)
              }}</span>
              <span v-if="isShared(wishlist)" class="badge bg-lavender">
                <Icon name="ic:outline-group" size="14" />
                {{ $t('members.sharedBadge') }}
              </span>
              <span
                :class="['badge', wishlist.public ? 'bg-mint' : 'bg-bg-deep']"
              >
                <Icon
                  :name="
                    wishlist.public ? 'ic:outline-public' : 'ic:outline-lock'
                  "
                  size="14"
                />
                {{
                  $t(wishlist.public ? 'wishlist.public' : 'wishlist.private')
                }}
              </span>
            </div>
          </template>
        </Tile>
        <button
          v-if="!sortingMode"
          type="button"
          :class="[
            'min-h-[210px] flex flex-col items-center justify-center gap-3 p-6 cursor-pointer',
            'border-2 border-dashed border-ink rounded-[24px] font-bold text-lg',
            'hover:bg-paper/60 transition-colors',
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
          <NuxtLink
            to="/p/phone"
            class="inline-flex items-center gap-2 mt-3 font-bold underline underline-offset-4 hover:text-accent"
          >
            <Icon name="ic:outline-phone-iphone" size="20" />
            {{ $t('bookmarklet.phoneLink') }}
          </NuxtLink>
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
