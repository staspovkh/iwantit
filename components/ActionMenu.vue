<script setup lang="ts">
import type { ActionMenuItem } from '~/types'

defineProps<{ items: ActionMenuItem[]; label?: string }>()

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
      :class="[
        'flex items-center justify-center w-11 h-11',
        'rounded-full bg-white/90 shadow-md cursor-pointer hover:bg-white',
      ]"
      :aria-label="label ?? $t('global.actions')"
      :title="label ?? $t('global.actions')"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-controls="menuId"
      @click.stop="open = !open"
    >
      <Icon name="ic:baseline-more-horiz" size="24" />
    </button>
    <ul
      v-if="open"
      :id="menuId"
      role="menu"
      class="absolute right-0 z-20 min-w-52 mt-2 py-1 bg-white rounded-xl shadow-xl border text-sm"
    >
      <li v-for="item in items" :key="item.label" role="none">
        <button
          type="button"
          role="menuitem"
          :class="[
            'flex items-center gap-3 w-full px-4 py-3 text-left cursor-pointer hover:bg-black/5',
            { 'text-error border-t': item.danger },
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
