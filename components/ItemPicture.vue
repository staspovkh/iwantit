<script setup lang="ts">
import { ensureIconSymbol } from '~/utils/iconSprite'
import { pickNoImageIcon } from '~/utils/noImage'

// A wish's picture inside its coloured frame (the parent gives the colour,
// border, rounding and overflow-hidden):
// - a photo covers the whole frame (or fits inside it, «whole»);
// - no photo, or one that failed to load: a line icon on the colour.
// Shop photos come through Cloudflare Image Transformations on our domain,
// resized to «width» and converted to AVIF/WebP, instead of a full-size
// file from each shop's own server.
const props = defineProps<{
  src?: string | null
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
  // Wish details: the shop's own full-size photo fades in over the resized
  // one (the tile's, usually already cached), and if the shop's file
  // doesn't load the resized one simply stays
  original?: boolean
}>()

const failed = ref(false)
watch(
  () => props.src,
  () => {
    failed.value = false
  },
)
const photo = computed(() => (props.src && !failed.value ? props.src : null))
// Only web addresses can be resized, not a file just picked on the device
const remote = computed(() => /^https?:\/\//i.test(photo.value ?? ''))
// Plain http would be blocked on our https page
const originalSrc = computed(() =>
  props.original && remote.value
    ? photo.value!.replace(/^http:/i, 'https:')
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
      { relative: originalSrc, 'opacity-60 grayscale': dimmed },
    ]"
    :fit="whole ? 'contain' : 'cover'"
    :src="photo"
    :provider="remote ? 'cloudflare' : undefined"
    :width="remote ? (width ?? 480) : undefined"
    :quality="remote ? 80 : undefined"
    :format="remote ? 'auto' : undefined"
    densities="x1"
    alt=""
    :loading="eager || preload ? 'eager' : 'lazy'"
    :fetchpriority="preload ? 'high' : undefined"
    @failed="failed = true"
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
