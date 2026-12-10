<script setup lang="ts">
import { ensureIconSymbol } from '~/utils/iconSprite'
import { SPRITE_ICONS } from '~/utils/iconSymbols'

// Icons with a symbol (`npm run icons`) are a short <use> reference to the
// page's sprite instead of the whole path in every place; any other icon
// still renders through <NuxtIcon>
const props = withDefaults(
  defineProps<{ name: string; size?: string | number }>(),
  { size: 24 },
)
const inSprite = computed(() => SPRITE_ICONS.has(props.name))
const id = computed(() => props.name.replace(':', '-'))
onMounted(() => {
  watch(id, ensureIconSymbol, { immediate: true })
})
</script>
<template>
  <svg
    v-if="inSprite"
    :width="size"
    :height="size"
    class="shrink-0"
    aria-hidden="true"
  >
    <use :href="`#${id}`" />
  </svg>
  <NuxtIcon v-else :name="name" :width="size" :height="size" />
</template>
