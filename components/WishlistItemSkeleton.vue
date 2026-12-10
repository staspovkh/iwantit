<script setup lang="ts">
// Placeholder for WishlistItemTile: same padding, square picture, two lines
// of name, price and the button row, so the grid doesn't jump on load.
withDefaults(defineProps<{ count?: number; buttons?: boolean }>(), {
  count: 6,
  buttons: true,
})
</script>
<template>
  <div
    v-for="index in count"
    :key="index"
    :class="[
      'flex flex-col h-full p-2 sm:p-3 bg-white/60 border-2 border-ink/15',
      'rounded-[20px] sm:rounded-[24px] animate-pulse',
    ]"
    aria-hidden="true"
  >
    <div class="aspect-square rounded-[14px] sm:rounded-[16px] bg-bg-deep" />
    <div class="flex flex-col flex-1 px-0.5 sm:px-1 pt-2.5 sm:pt-3">
      <div class="flex items-center h-[16.5px] sm:h-4">
        <span class="h-2.5 w-1/3 rounded-full bg-bg-deep" />
      </div>
      <div class="mt-0.5 flex flex-col justify-center gap-2 h-10">
        <span class="h-3 w-full rounded-full bg-bg-deep" />
        <span class="h-3 w-2/3 rounded-full bg-bg-deep" />
      </div>
      <div class="flex items-center h-6 sm:h-7 mt-1.5 sm:mt-2">
        <span class="h-4 sm:h-5 w-1/3 rounded-full bg-bg-deep" />
      </div>
      <div v-if="buttons" class="flex gap-2 mt-auto pt-2.5 sm:pt-3">
        <span class="h-[46px] flex-1 rounded-[14px] bg-bg-deep" />
        <span
          class="max-sm:hidden w-[46px] h-[46px] rounded-[14px] bg-bg-deep"
        />
      </div>
    </div>
  </div>
</template>
