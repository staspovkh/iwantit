<script setup lang="ts">
import type { WishlistItem } from '~/types/entities'
const props = defineProps<{ item: WishlistItem; withLabel?: boolean }>()
// 0 "Хочу" → one heart, 2 "Дуже дуже хочу" → three
const hearts = computed(
  () => Math.min(Math.max(props.item.level ?? 0, 0), 2) + 1,
)
</script>
<template>
  <div
    class="inline-flex items-center gap-1 px-2 py-1 bg-white rounded-full text-rose-500 text-xs font-semibold"
    :title="$t(`wishlist.level.${item.level ?? '0'}`)"
  >
    <span class="flex" aria-hidden="true">
      <Icon
        v-for="index in 3"
        :key="index"
        :name="
          index <= hearts
            ? 'ic:baseline-favorite'
            : 'ic:baseline-favorite-border'
        "
        :class="{ 'opacity-30': index > hearts }"
        size="16"
      />
    </span>
    <span :class="withLabel ? 'text-main' : 'sr-only'">
      {{ $t(`wishlist.level.${item.level ?? '0'}`) }}
    </span>
  </div>
</template>
