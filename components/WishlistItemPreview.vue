<script setup lang="ts">
import type { WishlistItem } from '~/types/entities'

const props = defineProps<{
  item: WishlistItem
  loading?: boolean
}>()

const hasData = computed(() =>
  Boolean(props.item.name || props.item.picture?.[0]),
)
</script>
<template>
  <div>
    <div v-if="loading || !hasData" class="animate-pulse" aria-hidden="true">
      <div class="aspect-square rounded-xl bg-gray-200" />
      <div class="mt-3 h-4 w-3/4 rounded bg-gray-200" />
      <div class="mt-2 h-4 w-1/3 rounded bg-gray-200" />
    </div>
    <WishlistItemTile v-else :item="item" preview inert />
  </div>
</template>
