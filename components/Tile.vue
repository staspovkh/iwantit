<script setup lang="ts">
import type { ActionMenuItem } from '~/types'

// The site-wide tile: a click anywhere opens it (link or `open` event), one
// button for the main action and a ⋯ menu for the rest, so a tile never
// gets crowded with buttons.
export type TileAction = {
  label: string
  icon?: string
  to?: string
  handler?: () => void
}

const props = defineProps<{
  title?: string | null
  // Where a click on the tile goes; without it a click emits `open`
  to?: string
  action?: TileAction
  menu?: ActionMenuItem[]
  // Sorting and other modes where the tile is not clickable
  static?: boolean
}>()
const emit = defineEmits<{ open: [] }>()

const clickable = computed(() => !props.static)
const visibleMenu = computed(
  () => props.menu?.filter((item) => !item.hidden) ?? [],
)
const titleClass = [
  'block font-display font-bold text-xl/7 break-words text-left',
  'after:absolute after:inset-0 after:rounded-[inherit] after:content-[""]',
  'focus-visible:outline-none focus-visible:after:outline-3',
  'focus-visible:after:outline-offset-2 focus-visible:after:outline-primary',
]
</script>
<template>
  <article
    :class="[
      'relative flex flex-col p-4 border-2 border-ink rounded-[24px] shadow-pop',
      // Above the neighbours while its ⋯ menu is open
      'focus-within:z-20',
      'transition-[translate,box-shadow] duration-150',
      clickable &&
        'hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-pop-lg',
    ]"
  >
    <slot name="media" />
    <div class="flex items-start gap-3">
      <slot name="avatar" />
      <div class="min-w-0 flex-1">
        <slot name="kicker" />
        <template v-if="title">
          <span
            v-if="!clickable"
            class="block font-display font-bold text-xl/7 break-words"
          >
            {{ title }}
          </span>
          <NuxtLink v-else-if="to" :to="to" :class="titleClass">
            {{ title }}
          </NuxtLink>
          <button
            v-else
            type="button"
            :class="[titleClass, 'cursor-pointer']"
            @click="emit('open')"
          >
            {{ title }}
          </button>
        </template>
        <slot name="meta" />
      </div>
    </div>
    <slot />
    <div
      v-if="!static && (action || visibleMenu.length)"
      class="relative z-10 flex items-center gap-2 mt-auto pt-5"
    >
      <Action
        v-if="action"
        button
        secondary
        small
        :icon="action.icon"
        :to="action.to"
        class="flex-1"
        @click="action.handler?.()"
      >
        {{ action.label }}
      </Action>
      <ActionMenu v-if="visibleMenu.length" :items="visibleMenu" />
    </div>
  </article>
</template>
