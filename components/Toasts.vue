<script setup lang="ts">
const { toasts, dismiss } = useToast()
</script>
<template>
  <div
    class="fixed z-[60] bottom-5 inset-x-4 flex flex-col items-center gap-2 pointer-events-none"
    aria-live="polite"
  >
    <div
      v-for="toast in toasts"
      :key="toast.id"
      :role="toast.type === 'error' ? 'alert' : 'status'"
      :class="[
        'pointer-events-auto flex items-center gap-3 max-w-md w-full sm:w-auto',
        'pl-3 pr-4 py-3 rounded-[18px] border-2 border-ink shadow-pop',
        'bg-night text-white font-semibold text-[15px]/5 !shadow-[5px_5px_0_var(--color-primary)]',
      ]"
    >
      <span
        :class="[
          'flex items-center justify-center w-8 h-8 shrink-0 rounded-[10px] text-ink',
          toast.type === 'error' ? 'bg-pink' : 'bg-mint',
        ]"
        aria-hidden="true"
      >
        <span v-if="toast.type === 'error'" class="font-display font-extrabold"
          >!</span
        >
        <Icon v-else name="ic:round-check" size="20" />
      </span>
      <span class="mr-auto">{{ toast.message }}</span>
      <button
        v-if="toast.action"
        type="button"
        class="font-extrabold text-sun underline underline-offset-4 cursor-pointer"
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
