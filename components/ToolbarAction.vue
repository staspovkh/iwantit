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
    button
    :secondary="!active"
    class="max-md:w-[52px] max-md:px-0"
  >
    <span class="hidden md:inline">{{ label }}</span>
  </Action>
</template>
