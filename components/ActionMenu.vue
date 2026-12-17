<script setup lang="ts">
import type { ActionMenuItem } from '~/types'

defineProps<{
  items: ActionMenuItem[]
  label?: string
  small?: boolean
  // 52px, to stand next to regular buttons
  large?: boolean
  // Replaces the look of the ⋯ button, e.g. for the avatar menu
  triggerClass?: string
}>()

const open = ref(false)
const rootRef = ref<HTMLElement>()
const menuRef = ref<HTMLElement>()
// The menu hangs from the button's right edge, below it; near a screen edge
// it switches to the left edge and/or opens upwards to stay in view
const alignLeft = ref(false)
const openUp = ref(false)
const EDGE = 8

const placeMenu = async () => {
  alignLeft.value = false
  openUp.value = false
  await nextTick()
  const button = rootRef.value?.getBoundingClientRect()
  const menu = menuRef.value?.getBoundingClientRect()
  if (!button || !menu) {
    return
  }
  const viewportWidth = document.documentElement.clientWidth
  if (menu.left < EDGE && button.left + menu.width <= viewportWidth - EDGE) {
    alignLeft.value = true
  }
  if (
    menu.bottom > window.innerHeight - EDGE &&
    button.top - menu.height - EDGE >= 0
  ) {
    openUp.value = true
  }
}
const menuId = useId()

const close = () => {
  open.value = false
}

const onDocumentClick = (event: MouseEvent) => {
  if (!rootRef.value?.contains(event.target as Node)) {
    close()
  }
}
const onKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') {
    close()
  }
}

watch(open, (value) => {
  if (value) {
    placeMenu()
    document.addEventListener('click', onDocumentClick)
    document.addEventListener('keydown', onKeydown)
  } else {
    document.removeEventListener('click', onDocumentClick)
    document.removeEventListener('keydown', onKeydown)
  }
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKeydown)
})

const select = (item: ActionMenuItem) => {
  close()
  item.handler()
}
</script>
<template>
  <div ref="rootRef" class="relative">
    <button
      type="button"
      :class="
        triggerClass ??
        (small ? 'btn-icon-sm' : large ? 'btn-icon-lg' : 'btn-icon')
      "
      :aria-label="label ?? $t('global.actions')"
      :title="label ?? $t('global.actions')"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-controls="menuId"
      @click.stop="open = !open"
    >
      <slot name="trigger">
        <Icon name="ic:baseline-more-horiz" :size="small ? '20' : '24'" />
      </slot>
    </button>
    <ul
      v-if="open"
      :id="menuId"
      ref="menuRef"
      role="menu"
      :class="[
        'absolute z-20 min-w-56 max-w-[calc(100vw-1rem)] p-1.5 bg-paper',
        alignLeft ? 'left-0' : 'right-0',
        openUp ? 'bottom-full mb-2' : 'top-full mt-2',
        'rounded-[18px] border-2 border-ink shadow-pop font-semibold text-[15px]',
      ]"
    >
      <li v-for="item in items" :key="item.label" role="none">
        <button
          type="button"
          :role="item.checked === undefined ? 'menuitem' : 'menuitemradio'"
          :aria-checked="item.checked"
          :class="[
            'flex items-center gap-3 w-full px-3 py-2.5 rounded-[12px] text-left cursor-pointer hover:bg-bg',
            { 'text-danger hover:bg-pink/15': item.danger },
          ]"
          @click="select(item)"
        >
          <template v-if="item.checked !== undefined">
            <Icon v-if="item.checked" name="ic:round-check" size="20" />
            <span v-else class="w-5 shrink-0" aria-hidden="true" />
          </template>
          <Icon v-if="item.icon" :name="item.icon" size="20" />
          {{ item.label }}
        </button>
      </li>
    </ul>
  </div>
</template>
