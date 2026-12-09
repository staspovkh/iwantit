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
    <span
      :class="[
        'inline-flex items-center justify-center w-20 h-20',
        'rounded-full bg-white shadow-md text-orange-500',
      ]"
    >
      <Icon :name="icon ?? 'ic:outline-card-giftcard'" size="40" />
    </span>
    <p class="mt-5 text-xl font-serif font-bold">{{ title }}</p>
    <p v-if="text" class="mt-2 text-black/60">{{ text }}</p>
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
