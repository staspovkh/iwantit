<script setup lang="ts">
import { ensureIconSymbol } from '~/utils/iconSprite'

// An icon is a short <use> reference to a symbol in the page's sprite
// (utils/iconSprite.ts); symbols come from `npm run icons`, which finds the
// names in the code, so a new icon needs that script run once
const props = withDefaults(
  defineProps<{ name: string; size?: string | number }>(),
  { size: 24 },
)
const id = computed(() => props.name.replace(':', '-'))
onMounted(() => {
  watch(id, ensureIconSymbol, { immediate: true })
})
</script>
<template>
  <svg :width="size" :height="size" class="shrink-0" aria-hidden="true">
    <use :href="`#${id}`" />
  </svg>
</template>
