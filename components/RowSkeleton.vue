<script setup lang="ts">
// Placeholder for a row with a square or round badge, a name and a line of
// small text under it (tags, co-owners). Matches their 72px height.
withDefaults(
  defineProps<{ count?: number; round?: boolean; trailing?: boolean }>(),
  { count: 3, trailing: true },
)
</script>
<template>
  <li
    v-for="index in count"
    :key="index"
    class="flex items-center gap-4 p-3 bg-white/60 border-2 border-ink/15 rounded-[18px] animate-pulse"
    aria-hidden="true"
  >
    <span
      :class="[
        'w-10 h-10 shrink-0 bg-bg-deep',
        round ? 'rounded-full' : 'rounded-[12px]',
      ]"
    />
    <span class="flex-1 min-w-0">
      <span class="flex items-center h-6">
        <span class="h-3.5 w-1/3 rounded-full bg-bg-deep" />
      </span>
      <span class="flex items-center h-5">
        <span class="h-3 w-1/5 rounded-full bg-bg-deep" />
      </span>
    </span>
    <span v-if="trailing" class="w-8 h-8 shrink-0 rounded-[10px] bg-bg-deep" />
  </li>
</template>
