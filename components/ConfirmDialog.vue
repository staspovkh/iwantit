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
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-500/50"
    @click="answer(false)"
  >
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
      class="w-full max-w-sm p-5 bg-white rounded-xl shadow-xl"
      @click.stop
    >
      <p id="confirm-title" class="font-bold text-lg/6">{{ request.title }}</p>
      <p v-if="request.message" class="mt-2 text-sm text-black/60">
        {{ request.message }}
      </p>
      <div class="flex justify-end gap-3 mt-5">
        <Action button secondary small @click="answer(false)">
          {{ $t('global.cancel') }}
        </Action>
        <Action
          ref="confirmRef"
          button
          small
          :class="{ '!bg-error hover:!bg-red-800': request.danger }"
          @click="answer(true)"
        >
          {{ request.confirmLabel ?? $t('global.yes') }}
        </Action>
      </div>
    </div>
  </div>
</template>
