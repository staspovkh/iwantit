<script setup lang="ts">
defineProps<{
  icon: string
  label: string
  to?: string
  active?: boolean
}>()
</script>
<template>
  <!-- Icon with a visible label on larger screens; the label stays the
       accessible name everywhere -->
  <Action
    :to="to"
    :icon="icon"
    :aria-label="label"
    :title="label"
    :class="[
      'min-h-11 min-w-11 justify-center px-2 rounded-lg text-sm font-semibold',
      { 'bg-stone-800 text-white hover:!text-white': active },
    ]"
  >
    <span class="hidden md:inline">{{ label }}</span>
  </Action>
</template>
