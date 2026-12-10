<script setup lang="ts">
// Phones and tablets: the account sections sit behind a ☰ button, so the header keeps the
// same height for guests and signed-in people. The panel drops below the
// header and closes on navigation, Escape or a click outside.
export type NavItem = {
  to: string
  label: string
  icon: string
  exact?: boolean
}

const props = defineProps<{ items: NavItem[] }>()
const route = useRoute()
const open = ref(false)
const rootRef = ref<HTMLElement>()
const panelId = useId()

const isActive = (item: NavItem) =>
  route.path === item.to || (!item.exact && route.path.startsWith(item.to))
const current = computed(() => props.items.find(isActive))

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
watch(() => route.fullPath, close)
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKeydown)
})
</script>
<template>
  <div ref="rootRef">
    <button
      type="button"
      class="btn-icon"
      :aria-label="$t('nav.menu')"
      :title="current ? $t(current.label) : $t('nav.menu')"
      :aria-expanded="open"
      :aria-controls="panelId"
      @click.stop="open = !open"
    >
      <Icon :name="open ? 'ic:round-close' : 'ic:round-menu'" size="24" />
    </button>
    <nav
      v-if="open"
      :id="panelId"
      :class="[
        'absolute inset-x-4 top-full z-40 grid gap-1 p-2',
        'bg-paper border-2 border-ink rounded-[18px] shadow-pop',
      ]"
      :aria-label="$t('nav.label')"
    >
      <NuxtLink
        v-for="item in items"
        :key="item.to"
        :to="item.to"
        :aria-current="isActive(item) ? 'page' : undefined"
        :class="[
          'flex items-center gap-3 px-3 py-3 rounded-[12px] font-bold',
          isActive(item) ? 'bg-ink text-paper' : 'hover:bg-bg-deep',
        ]"
      >
        <Icon :name="item.icon" size="22" />
        {{ $t(item.label) }}
      </NuxtLink>
    </nav>
  </div>
</template>
