<script setup lang="ts">
const { request, answer } = useConfirm()
const confirmRef = ref<{ $el: HTMLElement }>()

const onKeydown = (event: KeyboardEvent) => {
  if (request.value && event.key === 'Escape') {
    event.preventDefault()
    answer(false)
  }
}

watch(request, (value) => {
  if (value) {
    nextTick(() => confirmRef.value?.$el?.focus())
  }
})

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
</script>
<template>
  <div
    v-if="request"
    data-confirm-dialog
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-night/60 dark:bg-night/80"
    @click="answer(false)"
  >
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
      class="w-full max-w-[400px] p-6 bg-paper border-2 border-ink rounded-[28px] shadow-pop-lg"
      @click.stop
    >
      <span
        :class="[
          'flex items-center justify-center w-14 h-14 rounded-[16px] border-2 border-ink',
          'shadow-pop-sm -rotate-6',
          request.danger ? 'bg-pink' : 'bg-sun',
        ]"
        aria-hidden="true"
      >
        <Icon
          :name="
            request.danger ? 'ic:outline-delete' : 'ic:outline-help-outline'
          "
          size="28"
        />
      </span>
      <p id="confirm-title" class="mt-5 font-display font-bold text-xl/7">
        {{ request.title }}
      </p>
      <p v-if="request.message" class="mt-2 text-ink-muted">
        {{ request.message }}
      </p>
      <div class="grid grid-cols-2 gap-3 mt-6">
        <Action button secondary @click="answer(false)">
          {{ request.danger ? $t('confirm.keep') : $t('global.cancel') }}
        </Action>
        <Action
          ref="confirmRef"
          button
          :variant="request.danger ? 'danger' : undefined"
          @click="answer(true)"
        >
          {{ request.confirmLabel ?? $t('global.yes') }}
        </Action>
      </div>
    </div>
  </div>
</template>
