<script setup lang="ts">
import type { WishlistItem } from '~/types/entities'

const props = defineProps<{
  item: WishlistItem
  loading?: boolean
  index?: number
}>()

const hasData = computed(() =>
  Boolean(props.item.name || props.item.picture?.[0]),
)
</script>
<template>
  <div>
    <div v-if="loading || !hasData" aria-hidden="true">
      <WishlistItemSkeleton :count="1" :buttons="false" />
    </div>
    <WishlistItemTile v-else :item="item" :index="index" preview inert />
  </div>
</template>
