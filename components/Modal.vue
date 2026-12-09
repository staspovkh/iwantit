<script setup lang="ts">
const emit = defineEmits<{ close: [] }>()
const props = defineProps<{
  title?: string
  open?: boolean
  // 940px wide (item details)
  medium?: boolean
  // 1060px wide (add / edit item with its preview)
  wide?: boolean
  // No padding: the content lays itself out edge to edge
  bare?: boolean
  sticky?: boolean
  loading?: boolean
}>()
useScrollLock(computed(() => props.open))

const { t } = useI18n()
const { confirm } = useConfirm()

const dialogRef = ref<HTMLElement>()
const scrollRef = ref<HTMLElement>()
// Room the scrollbar leaves at the ends: the sticky header/footer, or at
// least the rounded corner
const CORNER_INSET = 28
let insetObserver: ResizeObserver | undefined
let insetMutations: MutationObserver | undefined

const updateScrollbarInsets = () => {
  const el = scrollRef.value
  if (!el) {
    return
  }
  const sticky = (edge: 'top' | 'bottom') =>
    Array.from(el.querySelectorAll<HTMLElement>(`.sticky.${edge}-0`))
      .filter((node) => node.offsetParent !== null)
      .reduce((max, node) => Math.max(max, node.offsetHeight), 0)
  // Sticky content inside (the form preview) sits right under the header
  el.style.setProperty('--modal-sticky-top', `${sticky('top')}px`)
  el.style.setProperty(
    '--scrollbar-inset-top',
    `${Math.max(CORNER_INSET, sticky('top') + 6)}px`,
  )
  el.style.setProperty(
    '--scrollbar-inset-bottom',
    `${Math.max(CORNER_INSET, sticky('bottom') + 6)}px`,
  )
}

const watchScrollbarInsets = () => {
  const el = scrollRef.value
  if (!el || typeof ResizeObserver === 'undefined') {
    return
  }
  const observeSticky = () => {
    insetObserver?.disconnect()
    el.querySelectorAll('.sticky').forEach((node) =>
      insetObserver?.observe(node),
    )
    updateScrollbarInsets()
  }
  insetObserver = new ResizeObserver(updateScrollbarInsets)
  insetMutations = new MutationObserver(observeSticky)
  insetMutations.observe(el, { childList: true, subtree: true })
  observeSticky()
}

const unwatchScrollbarInsets = () => {
  insetObserver?.disconnect()
  insetMutations?.disconnect()
  insetObserver = undefined
  insetMutations = undefined
}

// The panel exists only while open (also when it is open on page load)
watch(scrollRef, (el) => {
  unwatchScrollbarInsets()
  if (el) {
    watchScrollbarInsets()
  }
})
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
    unwatchScrollbarInsets()
  }
})
</script>
<template>
  <section
    v-if="open"
    :class="[
      'fixed inset-0 z-40 flex items-end md:items-center justify-center',
      'md:px-8 md:py-7 bg-ink/60',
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
        'relative w-full outline-none',
        {
          'md:max-w-[1060px]': wide,
          'md:max-w-[940px]': medium && !wide,
          'md:max-w-[460px]': !medium && !wide,
        },
      ]"
      @click.stop
      @input="dirty = true"
    >
      <div
        ref="scrollRef"
        :class="[
          'max-h-[92dvh] md:max-h-[calc(100dvh-3.5rem)] overflow-y-auto overscroll-contain scrollbar-fun',
          'bg-white border-2 border-b-0 md:border-b-2 border-ink',
          'rounded-t-[28px] md:rounded-[32px] md:shadow-pop-xl',
        ]"
      >
        <!-- Drag handle look of a bottom sheet on phones -->
        <div
          v-if="!title"
          class="md:hidden absolute top-2 inset-x-0 z-20 flex justify-center pointer-events-none"
        >
          <span class="w-12 h-1.5 rounded-full bg-ink/25" />
        </div>
        <div
          v-if="title"
          :class="[
            'sticky top-0 z-10 bg-white border-b-2 border-ink/10',
            'px-5 md:px-8 pt-5 md:pt-4 pb-3.5 md:pb-3 pr-16 md:pr-8',
          ]"
        >
          <div class="md:hidden flex justify-center -mt-2 mb-3">
            <span class="w-12 h-1.5 rounded-full bg-ink/25" />
          </div>
          <p
            :id="titleId"
            class="font-display font-bold text-xl/7 md:text-2xl/8"
          >
            {{ $t(title) }}
          </p>
        </div>
        <div :class="{ 'px-5 md:px-8 py-5 md:py-4': !bare }">
          <slot />
        </div>
        <div
          v-if="$slots.footer"
          :class="[
            'sticky bottom-0 z-10 bg-white border-t-2 border-ink/10',
            'px-5 md:px-8 py-3.5 md:py-3 flex justify-end gap-3',
          ]"
        >
          <slot name="footer" />
        </div>
      </div>
      <button
        type="button"
        :class="[
          'absolute z-30 flex items-center justify-center cursor-pointer',
          'top-3 right-3 w-10 h-10 md:-top-[18px] md:-right-[18px] md:w-12 md:h-12',
          'bg-sun border-2 border-ink rounded-[14px] shadow-pop-sm',
          'transition-[transform,box-shadow] duration-100',
          'active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
        ]"
        :title="$t('global.close')"
        :aria-label="$t('global.close')"
        @click="requestClose()"
      >
        <Icon name="ic:round-close" size="24" />
      </button>
    </div>
    <Spinner :loading="loading" />
  </section>
</template>
