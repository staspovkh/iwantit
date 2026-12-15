<script setup lang="ts">
import type { WishlistItem } from '~/types/entities'
defineProps<{ item: WishlistItem }>()
const { checkReservation } = useReservation()
</script>
<template>
  <span
    v-if="item.completed || item.reserve || checkReservation(item.id)"
    :class="[
      'badge shadow-pop-xs',
      item.completed || checkReservation(item.id) ? 'bg-mint' : 'bg-sun',
    ]"
  >
    <Icon v-if="item.completed" name="ic:round-check" size="14" />
    {{
      $t(
        item.completed
          ? 'item.completedBadge'
          : checkReservation(item.id)
            ? 'global.reserved_by_me'
            : 'global.reserved',
      )
    }}
  </span>
</template>
