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
      'min-h-[46px] min-w-[46px] justify-center px-3 rounded-[14px] border-2 border-ink',
      'font-bold text-[15px] shadow-pop-sm transition-[transform,box-shadow] duration-100',
      'active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
      active
        ? 'bg-primary text-white hover:!text-white'
        : 'bg-white hover:!text-ink',
    ]"
  >
    <span class="hidden md:inline">{{ label }}</span>
  </Action>
</template>
