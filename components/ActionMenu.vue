<script setup lang="ts">
import type { ActionMenuItem } from '~/types'

defineProps<{
  items: ActionMenuItem[]
  label?: string
  small?: boolean
  // Replaces the look of the ⋯ button, e.g. for the avatar menu
  triggerClass?: string
}>()

const open = ref(false)
const rootRef = ref<HTMLElement>()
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
        triggerClass ?? [
          'flex items-center justify-center bg-white border-2 border-ink cursor-pointer',
          'transition-[transform,box-shadow] duration-100 active:translate-x-[2px]',
          'active:translate-y-[2px] active:shadow-none',
          small
            ? 'w-8 h-8 rounded-[10px] shadow-[2px_2px_0_var(--color-ink)]'
            : 'w-[46px] h-[46px] rounded-[14px] shadow-pop-sm',
        ]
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
      role="menu"
      :class="[
        'absolute right-0 z-20 min-w-56 mt-2 p-1.5 bg-white',
        'rounded-[18px] border-2 border-ink shadow-pop font-semibold text-[15px]',
      ]"
    >
      <li v-for="item in items" :key="item.label" role="none">
        <button
          type="button"
          role="menuitem"
          :class="[
            'flex items-center gap-3 w-full px-3 py-2.5 rounded-[12px] text-left cursor-pointer hover:bg-bg',
            { 'text-danger hover:bg-pink/15': item.danger },
          ]"
          @click="select(item)"
        >
          <Icon v-if="item.icon" :name="item.icon" size="20" />
          {{ item.label }}
        </button>
      </li>
    </ul>
  </div>
</template>
