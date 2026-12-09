<script setup lang="ts">
import type { WishlistItem } from '~/types/entities'

const { t } = useI18n()
const localePath = useLocalePath()
const { loading: wishlistsLoading, wishlists, getWishlists } = useWishlists()
const { loading: itemLoading, add: addItem } = useEntities<WishlistItem>(
  'item',
  undefined,
  { key: 'bookmarklet' },
)

const parsing = ref(true)
const item = ref<WishlistItem | undefined>()
const wishlistId = ref('')
const failed = ref(false)

const loading = computed(
  () => parsing.value || wishlistsLoading.value || itemLoading.value,
)

onMounted(async () => {
  const payload = readBookmarkletPayload(window.location.hash)
  // Drop the page markup from the address bar
  history.replaceState(history.state, '', window.location.pathname)

  const [parsed] = await Promise.all([
    payload ? parseWishlistItem(payload.url, payload.html) : undefined,
    getWishlists(),
  ])
  if (parsed) {
    item.value = { ...parsed, id: '' } as WishlistItem
  }
  wishlistId.value = wishlists.value[0]?.id ?? ''
  parsing.value = false
})

const submit = async (data: Partial<WishlistItem>) => {
  const wishlist = wishlists.value.find((w) => w.id === wishlistId.value)
  if (!wishlist) {
    return
  }
  failed.value = false
  const ok = await addItem({ ...data, wishlist: wishlist.id }, false)
  if (ok) {
    return navigateTo(localePath(`/${wishlist.slug || wishlist.id}`))
  }
  failed.value = true
}

useSeoMeta({
  title: t('bookmarklet.addTitle'),
})

definePageMeta({
  middleware: ['auth'],
})
</script>
<template>
  <WishlistLayout :title="$t('bookmarklet.addTitle')" :loading="loading">
    <div v-if="!parsing" class="max-w-3xl mx-auto">
      <p v-if="!wishlists.length" class="text-center">
        {{ $t('bookmarklet.noWishlists') }}
        <Action class="underline" :to="localePath('/account')">
          {{ $t('account.wishlists.title') }}
        </Action>
      </p>
      <template v-else>
        <label class="block mb-6">
          <span class="block mb-2 font-bold">
            {{ $t('bookmarklet.wishlist') }}
          </span>
          <select
            v-model="wishlistId"
            :class="[
              'w-full px-3 py-[0.6875rem] border rounded-lg bg-white',
              'border-black/30 focus:border-black/70 outline-none',
            ]"
          >
            <option v-for="w in wishlists" :key="w.id" :value="w.id">
              {{ w.name }}
            </option>
          </select>
        </label>
        <p v-if="failed" class="mb-6 text-red-600">
          {{ $t('bookmarklet.saveError') }}
        </p>
        <WishlistItemForm
          :item="item"
          :submitting="itemLoading"
          @submitted="submit($event)"
        />
      </template>
    </div>
  </WishlistLayout>
</template>
