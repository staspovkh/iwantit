<script setup lang="ts">
withDefaults(defineProps<{ size?: number; text?: boolean }>(), {
  size: 40,
  text: true,
})
</script>
<template>
  <span class="inline-flex items-center gap-2.5">
    <span
      :class="[
        'flex items-center justify-center shrink-0 bg-sun border-2 border-ink',
        'shadow-pop-sm -rotate-6',
      ]"
      :style="{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: `${Math.round(size * 0.3)}px`,
      }"
      aria-hidden="true"
    >
      <Icon
        name="ic:outline-card-giftcard"
        :size="String(Math.round(size * 0.55))"
      />
    </span>
    <span
      v-if="text"
      class="font-display font-extrabold text-xl tracking-tight"
    >
      iWantIt
    </span>
  </span>
</template>
