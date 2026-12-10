<script setup lang="ts">
defineProps<{ loading?: boolean }>()
</script>
<template>
  <!-- Small, non-blocking indicator: the page stays visible and usable -->
  <div
    v-if="loading"
    :class="[
      'fixed z-50 top-4 left-1/2 -translate-x-1/2 flex items-center',
      'gap-2 px-4 py-2 rounded-full bg-paper border-2 border-ink shadow-pop-sm text-sm font-bold',
    ]"
    role="status"
  >
    <Icon name="ic:baseline-autorenew" class="animate-spin" size="18" />
    <span>{{ $t('global.loading') }}</span>
  </div>
</template>
