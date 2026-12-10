<script setup lang="ts">
import type { WishlistItem } from '~/types/entities'

// Adding a wish from outside the app. The page is opened by:
// - the bookmarklet: the shop's page markup in the URL hash;
// - «Поділитися → iWantIt» on Android (share_target in site.webmanifest) and
//   the iOS shortcut: ?url=, ?text=, ?title= (see utils/share.ts).
// A guest signs in here, and the Google round trip brings them back to this
// page with the same link (the pending cookie, see codeRedirect).
const LAST_WISHLIST_KEY = 'iwantit:lastWishlist'

const { t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const { user } = useUser()
const { wishlists, getWishlists } = useWishlists()
const { loading: itemLoading, add: addItem } = useEntities<WishlistItem>(
  'item',
  undefined,
  { key: 'bookmarklet' },
)

// The form shows at once, locked until the lists are here; it reads the
// shop's page itself (parseOnMount), so the link is visible meanwhile
const ready = ref(false)
const item = ref<WishlistItem | undefined>()
const parseHtml = ref<string>()
const wishlistId = ref('')
const failed = ref(false)

const wishlistOptions = computed(() =>
  wishlists.value.map((w) => ({ label: w.name ?? w.id, value: w.id })),
)

const shared = computed(() => readSharedInput(route.query))

const lastWishlist = () => {
  try {
    return localStorage.getItem(LAST_WISHLIST_KEY) ?? ''
  } catch {
    return ''
  }
}

let started = false
const start = async () => {
  if (started || !user.value) {
    return
  }
  started = true
  const pending = usePendingSave().get()
  if (pending?.id === 'add') {
    usePendingSave().set(null)
  }

  const payload = readBookmarkletPayload(window.location.hash)
  const input = shared.value
  // Drop the page markup and the shared text from the address bar
  history.replaceState(history.state, '', window.location.pathname)

  const url = payload?.url || input?.url
  if (url || input?.name) {
    // The shared words stay as the name if the shop's page can't be read
    item.value = { link: url, name: input?.name, id: '' } as WishlistItem
  }
  parseHtml.value = payload?.html
  await getWishlists()
  const last = lastWishlist()
  wishlistId.value =
    wishlists.value.find((w) => w.id === last)?.id ??
    wishlists.value[0]?.id ??
    ''
  ready.value = true
}

onMounted(start)
watch(user, start)

const submit = async (data: Partial<WishlistItem>) => {
  const wishlist = wishlists.value.find((w) => w.id === wishlistId.value)
  if (!wishlist) {
    return
  }
  failed.value = false
  const ok = await addItem({ ...data, wishlist: wishlist.id }, false)
  if (ok) {
    try {
      localStorage.setItem(LAST_WISHLIST_KEY, wishlist.id)
    } catch {
      /* empty */
    }
    return navigateTo(localePath(`/${wishlist.slug || wishlist.id}`))
  }
  failed.value = true
}

useSeoMeta({
  title: t('bookmarklet.addTitle'),
  robots: 'noindex',
})
</script>
<template>
  <WishlistLayout :title="$t('bookmarklet.addTitle')">
    <div
      v-if="!user"
      class="max-w-[520px] card shadow-pop-lg p-7 md:p-10 text-center mx-auto"
    >
      <div class="flex justify-center">
        <Logo :size="72" :text="false" />
      </div>
      <p class="mt-6 font-display font-bold text-xl">
        {{ $t('share.loginTitle') }}
      </p>
      <p class="mt-3 text-ink-soft font-medium">
        {{ $t('share.loginText') }}
      </p>
      <p
        v-if="shared?.url || shared?.name"
        class="mt-5 px-4 py-3 rounded-[14px] bg-lavender text-sm font-semibold break-all"
      >
        {{ shared.url || shared.name }}
      </p>
      <LoginButton
        class="w-full mt-7"
        :pending="{ id: 'add', path: route.fullPath }"
      />
    </div>
    <!-- Shown at once, locked until the lists and the shared link are in -->
    <div v-else class="max-w-[1060px] card p-5 md:p-8">
      <p v-if="ready && !wishlists.length" class="text-center">
        {{ $t('bookmarklet.noWishlists') }}
        <Action class="underline" :to="localePath('/my')">
          {{ $t('account.wishlists.title') }}
        </Action>
      </p>
      <template v-else>
        <Select
          type="select"
          name="wishlist"
          label="bookmarklet.wishlist"
          class="mb-6 md:max-w-[440px]"
          :options="wishlistOptions"
          :disabled="!ready"
          :value="wishlistId"
          @update:value="wishlistId = String($event)"
        />
        <p v-if="failed" role="alert" class="mb-6 font-bold text-danger">
          {{ $t('bookmarklet.saveError') }}
        </p>
        <WishlistItemForm
          :item="item"
          :submitting="itemLoading"
          :disabled="!ready"
          :parse-html="parseHtml"
          parse-on-mount
          inline
          @submitted="submit($event)"
        />
      </template>
    </div>
  </WishlistLayout>
</template>
