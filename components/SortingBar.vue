<script setup lang="ts">
defineEmits<{ done: []; cancel: [] }>()
</script>
<template>
  <div
    :class="[
      'sticky top-2 z-30 flex flex-wrap items-center justify-between gap-3',
      'mb-6 px-4 py-3 rounded-[18px] border-2 border-ink bg-night text-white shadow-[5px_5px_0_var(--color-primary)]',
    ]"
    role="status"
  >
    <span class="flex items-center gap-2 font-semibold">
      <Icon name="ic:baseline-drag-indicator" size="20" />
      {{ $t('sorting.hint') }}
    </span>
    <span class="flex gap-2">
      <Action button secondary small @click="$emit('cancel')">
        {{ $t('global.cancel') }}
      </Action>
      <Action button small variant="sun" @click="$emit('done')">
        {{ $t('sorting.done') }}
      </Action>
    </span>
  </div>
</template>
