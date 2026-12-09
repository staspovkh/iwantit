<script setup lang="ts">
withDefaults(defineProps<{ count?: number }>(), { count: 6 })
</script>
<template>
  <div
    v-for="index in count"
    :key="index"
    class="animate-pulse"
    aria-hidden="true"
  >
    <div class="aspect-square rounded-xl bg-white/70" />
    <div class="mt-3 h-4 w-3/4 rounded bg-white/70" />
    <div class="mt-2 h-4 w-1/3 rounded bg-white/70" />
  </div>
</template>
