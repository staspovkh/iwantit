<script setup lang="ts">
defineProps<{
  title?: string | null
  loading?: boolean
}>()
</script>
<template>
  <div>
    <slot name="hero">
      <div
        v-if="title || $slots['actions']"
        class="flex flex-wrap items-end justify-between gap-4 mb-8 md:mb-10"
      >
        <div class="min-w-0">
          <slot name="kicker" />
          <h1
            v-if="title"
            class="font-display font-bold text-[28px]/9 md:text-[40px]/12 break-words"
          >
            {{ title }}
          </h1>
          <div
            v-if="$slots['meta']"
            class="flex flex-wrap items-center gap-2 mt-3"
          >
            <slot name="meta" />
          </div>
        </div>
        <div v-if="$slots['actions']" class="flex flex-wrap gap-2 items-center">
          <slot name="actions" />
        </div>
      </div>
    </slot>
    <slot name="before-grid" />
    <div
      v-if="$slots['grid']"
      id="grid"
      :class="[
        'grid grid-cols-2 gap-x-3 gap-y-5',
        'sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] sm:gap-7',
      ]"
    >
      <slot name="grid" />
    </div>
    <slot />
    <Spinner :loading="loading" />
  </div>
</template>
