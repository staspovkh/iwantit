<script setup lang="ts">
defineEmits<{ done: []; cancel: [] }>()
</script>
<template>
  <div
    :class="[
      'sticky top-2 z-30 flex flex-wrap items-center justify-between gap-3',
      'mb-6 px-4 py-3 rounded-xl bg-stone-800 text-white shadow-lg',
    ]"
    role="status"
  >
    <span class="flex items-center gap-2 text-sm">
      <Icon name="ic:baseline-drag-indicator" size="20" />
      {{ $t('sorting.hint') }}
    </span>
    <span class="flex gap-2">
      <Action button secondary small @click="$emit('cancel')">
        {{ $t('global.cancel') }}
      </Action>
      <Action
        button
        small
        class="!bg-white !text-stone-800"
        @click="$emit('done')"
      >
        {{ $t('sorting.done') }}
      </Action>
    </span>
  </div>
</template>
