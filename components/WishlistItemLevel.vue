<script setup lang="ts">
import type { WishlistItem } from '~/types/entities'
const props = defineProps<{ item: WishlistItem; withLabel?: boolean }>()
// 0 "Було б непогано" → one heart, 2 "Дуже хочу" → three
const hearts = computed(
  () => Math.min(Math.max(props.item.level ?? 0, 0), 2) + 1,
)
</script>
<template>
  <div
    class="inline-flex items-center gap-2 font-bold"
    :title="$t(`wishlist.level.${item.level ?? '0'}`)"
  >
    <span class="flex gap-0.5 text-pink" aria-hidden="true">
      <Icon
        v-for="index in 3"
        :key="index"
        :name="
          index <= hearts
            ? 'ic:baseline-favorite'
            : 'ic:baseline-favorite-border'
        "
        :class="{ 'text-ink/25': index > hearts }"
        size="22"
      />
    </span>
    <span :class="withLabel ? '' : 'sr-only'">
      {{ $t(`wishlist.level.${item.level ?? '0'}`) }}
    </span>
  </div>
</template>
