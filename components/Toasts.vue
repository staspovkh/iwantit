<script setup lang="ts">
const { toasts, dismiss } = useToast()
</script>
<template>
  <div
    class="fixed z-[60] bottom-4 inset-x-4 flex flex-col items-center gap-2 pointer-events-none"
    aria-live="polite"
  >
    <div
      v-for="toast in toasts"
      :key="toast.id"
      :role="toast.type === 'error' ? 'alert' : 'status'"
      :class="[
        'pointer-events-auto flex items-center gap-3 max-w-md w-full sm:w-auto',
        'px-4 py-3 rounded-xl shadow-xl text-sm text-white',
        {
          'bg-stone-800': toast.type !== 'error',
          'bg-error': toast.type === 'error',
        },
      ]"
    >
      <Icon
        :name="
          toast.type === 'error'
            ? 'ic:outline-error-outline'
            : 'ic:outline-check-circle'
        "
        size="20"
        class="shrink-0"
      />
      <span class="mr-auto">{{ toast.message }}</span>
      <button
        v-if="toast.action"
        type="button"
        class="font-bold underline underline-offset-2 cursor-pointer"
        @click="(toast.action.handler(), dismiss(toast.id))"
      >
        {{ toast.action.label }}
      </button>
      <button
        type="button"
        class="cursor-pointer opacity-70 hover:opacity-100"
        :aria-label="$t('global.close')"
        @click="dismiss(toast.id)"
      >
        <Icon name="ic:outline-close" size="18" />
      </button>
    </div>
  </div>
</template>
