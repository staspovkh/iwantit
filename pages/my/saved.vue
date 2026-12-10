<script setup lang="ts">
import type { SavedWishlist } from '~/composables/useSaved'
import type { ActionMenuItem } from '~/types'

const { t } = useI18n()
const { user } = useUser()
const { saved, loaded, loading, getSaved, unsave } = useSaved()
const { confirm } = useConfirm()
const toast = useToast()

const listUrl = (list: SavedWishlist) => `/${list.slug || list.id}`
const initial = (list: SavedWishlist) =>
  (list.ownerName || list.name || '?').trim().charAt(0).toUpperCase()

const confirmRemove = async (list: SavedWishlist) => {
  if (
    await confirm({
      title: t('saved.removeTitle', { name: list.name ?? '' }),
      message: t('saved.removeText'),
      confirmLabel: t('saved.remove'),
    })
  ) {
    unsave(list.id)
  }
}

const share = async (list: SavedWishlist) => {
  const url = `${useRequestURL().origin}${listUrl(list)}`
  try {
    await navigator.clipboard.writeText(url)
    toast.success(t('share.copied'))
  } catch {
    toast.show(url, { timeout: 10000 })
  }
}

const menuItems = (list: SavedWishlist): ActionMenuItem[] => [
  {
    label: t('saved.share'),
    icon: 'ic:outline-share',
    handler: () => share(list),
  },
  {
    label: t('saved.remove'),
    icon: 'ic:round-bookmark-remove',
    danger: true,
    handler: () => confirmRemove(list),
  },
]

watch(
  () => user.value?.id,
  (id) => {
    if (id) {
      getSaved(true)
    }
  },
  { immediate: true },
)

useHead({ title: t('saved.title') })

definePageMeta({
  middleware: ['auth'],
})
</script>
<template>
  <WishlistLayout v-if="user">
    <template #hero>
      <div class="mb-8 md:mb-10">
        <h1
          class="font-display font-bold text-[32px]/10 md:text-[44px]/[3.25rem]"
        >
          {{ $t('saved.title') }}
        </h1>
        <p class="mt-2 max-w-xl text-ink-soft font-medium">
          {{ $t('saved.lead') }}
        </p>
      </div>
    </template>
    <div
      v-if="!loaded"
      class="grid gap-5 sm:grid-cols-[repeat(auto-fill,minmax(340px,1fr))]"
    >
      <div
        v-for="index in 3"
        :key="index"
        class="h-[104px] rounded-[24px] bg-white/60 border-2 border-ink/15 animate-pulse"
      />
    </div>
    <EmptyState
      v-else-if="!saved.length"
      icon="ic:round-bookmark-border"
      :title="$t('saved.emptyTitle')"
      :text="$t('saved.emptyText')"
    />
    <div
      v-else
      :class="[
        'grid gap-5 sm:grid-cols-[repeat(auto-fill,minmax(300px,1fr))] sm:gap-7',
        { 'opacity-60 pointer-events-none': loading },
      ]"
    >
      <Tile
        v-for="(list, index) in saved"
        :key="list.id"
        :title="list.name"
        :to="listUrl(list)"
        :action="{
          label: $t('saved.open'),
          icon: 'ic:round-arrow-forward',
          to: listUrl(list),
        }"
        :menu="menuItems(list)"
        :class="itemColor(index)"
      >
        <template #avatar>
          <span
            :class="[
              'flex items-center justify-center w-12 h-12 shrink-0 bg-white',
              'border-2 border-ink rounded-full font-display font-bold text-lg',
            ]"
            aria-hidden="true"
          >
            {{ initial(list) }}
          </span>
        </template>
        <template #kicker>
          <p v-if="list.ownerName" class="text-sm font-bold text-ink-soft">
            {{ list.ownerName }}
          </p>
        </template>
        <template #meta>
          <p class="mt-1 text-sm font-semibold">
            {{
              $t(`wishlist.count.${pluralIndex(list.count)}`, {
                count: list.count,
              })
            }}
          </p>
        </template>
      </Tile>
    </div>
  </WishlistLayout>
</template>
