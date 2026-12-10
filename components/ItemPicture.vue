<script setup lang="ts">
import { ensureIconSymbol } from '~/utils/iconSprite'
import { pickNoImageIcon } from '~/utils/noImage'

// A wish's picture inside its coloured frame (the parent gives the colour,
// border, rounding and overflow-hidden):
// - an ordinary photo covers the whole frame;
// - a cut-out product (transparent background) stands on the frame colour;
// - no photo, or one that failed to load: a line icon on the colour.
const props = defineProps<{
  src?: string | null
  // Name and id choose the icon: by keywords, otherwise by a stable hash
  name?: string | null
  seed?: string | null
  // Taken or done: greyed out
  dimmed?: boolean
  // Room around a cut-out product
  padClass?: unknown
  // Size of the icon
  iconClass?: unknown
  preload?: boolean
  // Never crop: the whole picture stays visible (wish details)
  whole?: boolean
}>()

const failed = ref(false)
watch(
  () => props.src,
  () => {
    failed.value = false
  },
)
const photo = computed(() => (props.src && !failed.value ? props.src : null))
const cutOut = usePictureAlpha(() => photo.value)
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
      { 'opacity-60 grayscale': dimmed },
    ]"
    :fit="cutOut || whole ? 'contain' : 'cover'"
    :src="photo"
    alt=""
    :preload="preload"
    @failed="failed = true"
  />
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
