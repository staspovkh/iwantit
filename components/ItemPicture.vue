<script setup lang="ts">
import { ensureIconSymbol } from '~/utils/iconSprite'
import { pickNoImageIcon } from '~/utils/noImage'
import { isOwnPicture, pictureSource } from '~/utils/pictures'

// A wish's picture inside its coloured frame (the parent gives the colour,
// border, rounding and overflow-hidden):
// - a cut-out product (background removed on request) stands on the colour;
// - a photo that keeps its background covers the frame (or fits, «whole»);
// - no photo, or one that failed to load: a line icon on the colour.
// Saved wishes have our own 800px WebP first in «picture» (utils/pictures,
// server/utils/itemPicture.ts). Until it exists (the form preview, older
// wishes) the source comes through Cloudflare Image Transformations,
// resized to «width», with the background cut the same way.
const props = defineProps<{
  // The item's picture list: [ours, source] or [source]
  picture?: Array<string | null> | null
  // The owner asked to cut the product out of its photo
  removeBackground?: boolean | null
  // Name and id choose the icon: by keywords, otherwise by a stable hash
  name?: string | null
  seed?: string | null
  // Taken or done: greyed out
  dimmed?: boolean
  // Size of the icon
  iconClass?: unknown
  preload?: boolean
  // Above the fold: load at once instead of lazily
  eager?: boolean
  // Largest CSS width the picture is shown at, for resizing
  width?: number
  // Never crop: the whole picture stays visible (wish details)
  whole?: boolean
  // Wish details: a photo with its background gets the shop's full-size
  // file faded in over the resized one (usually already cached); if that
  // doesn't load the resized one simply stays
  original?: boolean
  // Room around a cut-out product
  padClass?: unknown
}>()

const own = computed(() =>
  isOwnPicture(props.picture?.[0]) ? props.picture![0]! : null,
)
const source = computed(() => pictureSource(props.picture) ?? null)
const cutOut = computed(() => Boolean(props.removeBackground))

// Our copy first; if it doesn't load, the source; then the icon
const failedOwn = ref(false)
const failed = ref(false)
watch(
  () => props.picture?.join(' '),
  () => {
    failedOwn.value = false
    failed.value = false
  },
)
const useOwn = computed(() => Boolean(own.value && !failedOwn.value))
const photo = computed(() => {
  if (useOwn.value) {
    return own.value
  }
  return source.value && !failed.value ? source.value : null
})
const onFailed = () => {
  if (useOwn.value) {
    failedOwn.value = true
  } else {
    failed.value = true
  }
}
// Only web addresses can be resized, not a file just picked on the device.
// Our own 800px copy is resized too: tiles need far less, and the result
// keeps its year-long cache
const resize = computed(() => /^https?:\/\//i.test(photo.value ?? ''))
// A cut-out in the wish details has no full-size original over it: show
// our copy at its full size there
const resizeWidth = computed(() =>
  props.original && cutOut.value && useOwn.value ? 800 : (props.width ?? 480),
)
// Plain http would be blocked on our https page
const originalSrc = computed(() =>
  props.original && !cutOut.value && source.value?.match(/^https?:\/\//i)
    ? source.value.replace(/^http:/i, 'https:')
    : null,
)
const originalLoaded = ref(false)
watch(originalSrc, () => {
  originalLoaded.value = false
})
// The icon's lines are a symbol in the page's sprite (utils/iconSprite)
const iconId = computed(
  () => `noimage-${pickNoImageIcon(props.name, props.seed)}`,
)
onMounted(() => {
  watch(iconId, ensureIconSymbol, { immediate: true })
})
</script>
<template>
  <Image
    v-if="photo"
    :class="[
      'w-full h-full',
      cutOut && (padClass ?? 'p-[8%]'),
      { relative: originalSrc, 'opacity-60 grayscale': dimmed },
    ]"
    :fit="whole || cutOut ? 'contain' : 'cover'"
    :src="photo"
    :provider="resize ? 'cloudflare' : undefined"
    :width="resize ? resizeWidth : undefined"
    :quality="resize ? 80 : undefined"
    :format="resize ? 'auto' : undefined"
    :modifiers="
      resize && cutOut && !useOwn ? { segment: 'foreground' } : undefined
    "
    densities="x1"
    alt=""
    :loading="eager || preload ? 'eager' : 'lazy'"
    :fetchpriority="preload ? 'high' : undefined"
    @failed="onFailed"
  >
    <img
      v-if="originalSrc"
      :src="originalSrc"
      alt=""
      decoding="async"
      :class="[
        'absolute inset-0 block w-full h-full transition-opacity duration-300',
        whole ? 'object-contain' : 'object-cover',
        originalLoaded ? 'opacity-100' : 'opacity-0',
      ]"
      @load="originalLoaded = true"
    />
  </Image>
  <span
    v-else
    :class="[
      'flex items-center justify-center w-full h-full text-ink',
      { 'opacity-50': dimmed },
    ]"
    aria-hidden="true"
  >
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.4"
      stroke-linecap="round"
      stroke-linejoin="round"
      :class="iconClass ?? 'w-1/2 max-w-[72px] h-auto'"
    >
      <use :href="`#${iconId}`" />
    </svg>
  </span>
</template>
