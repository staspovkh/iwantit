<script setup lang="ts">
defineProps<{
  title?: string | null
  loading?: boolean
}>()
</script>
<template>
  <div>
    <div
      :class="[
        'mb-8 md:mb-10',
        {
          'grid gap-4 md:gap-6 md:grid-cols-[1fr_auto_1fr] md:before:block':
            $slots['actions'],
        },
      ]"
    >
      <div class="text-center">
        <h1
          v-if="title"
          class="text-2xl font-serif font-bold tracking-wide break-words"
        >
          {{ title }}
        </h1>
        <div
          v-if="$slots['meta']"
          class="flex flex-wrap items-center justify-center gap-2 mt-2"
        >
          <slot name="meta" />
        </div>
      </div>
      <div
        v-if="$slots['actions']"
        class="flex flex-wrap gap-1 items-center justify-center md:justify-end"
      >
        <slot name="actions" />
      </div>
    </div>
    <div
      v-if="$slots['grid']"
      id="grid"
      :class="[
        'grid grid-cols-2 gap-x-3 gap-y-8',
        'sm:grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] md:gap-x-4 md:gap-y-10',
      ]"
    >
      <slot name="grid" />
    </div>
    <slot />
    <Spinner :loading="loading" />
  </div>
</template>
