<script setup lang="ts">
withDefaults(defineProps<{ count?: number }>(), { count: 6 })
</script>
<template>
  <div
    v-for="index in count"
    :key="index"
    class="p-2 sm:p-3 bg-white/60 border-2 border-ink/15 rounded-[24px] animate-pulse"
    aria-hidden="true"
  >
    <div class="aspect-square rounded-[16px] bg-bg-deep" />
    <div class="mt-3 h-3 w-1/3 rounded bg-bg-deep" />
    <div class="mt-2 h-4 w-3/4 rounded bg-bg-deep" />
    <div class="mt-3 h-5 w-1/3 rounded bg-bg-deep" />
  </div>
</template>
