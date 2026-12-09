<script setup lang="ts">
const emit = defineEmits<{ close: [] }>()
const props = defineProps<{
  title?: string
  open?: boolean
  medium?: boolean
  sticky?: boolean
  loading?: boolean
}>()
useScrollLock(computed(() => props.open))

const { t } = useI18n()
const { confirm } = useConfirm()

const dialogRef = ref<HTMLElement>()
const titleId = useId()
// Set once the user types into a form inside the modal, so that an
// accidental backdrop tap or Escape doesn't throw their input away
const dirty = ref(false)
let lastFocused: HTMLElement | null = null

const focusableSelector =
  'a[href], button:not([disabled]), input:not([type="hidden"]):not([disabled]), ' +
  'select:not([disabled]), textarea:not([disabled]), [tabindex="0"]'

const getFocusable = () =>
  Array.from(
    dialogRef.value?.querySelectorAll<HTMLElement>(focusableSelector) ?? [],
  ).filter((el) => el.offsetParent !== null)

const requestClose = async () => {
  if (
    dirty.value &&
    !(await confirm({
      title: t('modal.discardTitle'),
      message: t('modal.discardMessage'),
      confirmLabel: t('modal.discard'),
      danger: true,
    }))
  ) {
    return
  }
  emit('close')
}

const onKeydown = (event: KeyboardEvent) => {
  if (!props.open) {
    return
  }
  if (event.key === 'Escape') {
    // A nested dialog (e.g. the confirm) handles its own Escape
    if (document.querySelector('[data-confirm-dialog]')) {
      return
    }
    event.preventDefault()
    requestClose()
  } else if (event.key === 'Tab') {
    const focusable = getFocusable()
    if (!focusable.length) {
      return
    }
    const first = focusable[0]!
    const last = focusable[focusable.length - 1]!
    const active = document.activeElement
    if (
      event.shiftKey &&
      (active === first || !dialogRef.value?.contains(active))
    ) {
      event.preventDefault()
      last.focus()
    } else if (
      !event.shiftKey &&
      (active === last || !dialogRef.value?.contains(active))
    ) {
      event.preventDefault()
      first.focus()
    }
  }
}

watch(
  () => props.open,
  (open) => {
    if (!import.meta.client) {
      return
    }
    if (open) {
      dirty.value = false
      lastFocused = document.activeElement as HTMLElement | null
      document.addEventListener('keydown', onKeydown)
      nextTick(() => {
        const field = dialogRef.value?.querySelector<HTMLElement>(
          'input:not([type="hidden"]), textarea',
        )
        ;(field ?? dialogRef.value)?.focus({ preventScroll: true })
      })
    } else {
      document.removeEventListener('keydown', onKeydown)
      lastFocused?.focus?.({ preventScroll: true })
      lastFocused = null
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (import.meta.client) {
    document.removeEventListener('keydown', onKeydown)
  }
})
</script>
<template>
  <section
    v-if="open"
    :class="[
      'fixed inset-0 z-40 flex items-center justify-center p-4 bg-gray-500/50 backdrop-blur-xs',
    ]"
    @click="requestClose()"
  >
    <div
      ref="dialogRef"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="title ? titleId : undefined"
      tabindex="-1"
      :class="[
        'relative w-full max-h-[calc(100dvh-2.5rem)] px-4 pb-4',
        'bg-white shadow-md overflow-y-auto outline-none',
        {
          'max-w-3xl': medium,
          'max-w-md': !medium,
        },
      ]"
      @click.stop
      @input="dirty = true"
    >
      <div
        :class="[
          'flex items-center justify-between -mx-4 px-4 pt-4 pb-3 mb-1',
          { 'sticky top-0 z-10': sticky || title, 'bg-white': title },
        ]"
      >
        <p v-if="title" :id="titleId" class="font-bold">{{ $t(title) }}</p>
        <Action
          class="ml-auto -mr-1 -my-1 p-1 bg-white rounded-full relative z-1"
          icon="ic:outline-close"
          :title="$t('global.close')"
          :aria-label="$t('global.close')"
          @click="requestClose()"
        />
      </div>
      <slot />
    </div>
    <Spinner :loading="loading" />
  </section>
</template>
