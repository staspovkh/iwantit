<script setup lang="ts">
defineEmits<{ action: [] }>()
defineProps<{
  icon?: string
  title: string
  text?: string
  actionLabel?: string
}>()
</script>
<template>
  <div class="max-w-md mx-auto py-12 text-center">
    <!-- Two overlapping gift tiles -->
    <div class="relative w-[150px] h-[110px] mx-auto" aria-hidden="true">
      <span
        :class="[
          'absolute left-0 top-3 flex items-center justify-center w-[90px] h-[90px]',
          'bg-lavender border-2 border-ink rounded-[22px] shadow-pop -rotate-8',
        ]"
      />
      <span
        :class="[
          'absolute right-0 top-0 flex items-center justify-center w-[90px] h-[90px]',
          'bg-sun border-2 border-ink rounded-[22px] shadow-pop rotate-6',
        ]"
      >
        <Icon :name="icon ?? 'ic:outline-card-giftcard'" size="40" />
      </span>
    </div>
    <p class="mt-6 font-display font-bold text-2xl/8">{{ title }}</p>
    <p v-if="text" class="mt-2 text-ink-muted">{{ text }}</p>
    <Action
      v-if="actionLabel"
      button
      icon="ic:outline-plus"
      class="mx-auto mt-6 w-fit"
      @click="$emit('action')"
    >
      {{ actionLabel }}
    </Action>
  </div>
</template>
