<script setup lang="ts">
import type { ActionMenuItem } from '~/types'
import { LIKE_KEYS, type ProfileCard, SIZE_KEYS } from '~/types/profile'

// A questionnaire on the «Анкети» page: a click edits it, the button shows
// it as friends see it, the rest is in the ⋯ menu
const props = defineProps<{
  card?: ProfileCard
  title: string
  own?: boolean
  colorIndex?: number
}>()
const emit = defineEmits<{ edit: []; preview: []; remove: [] }>()
const { t } = useI18n()

// Short summary of what is filled in
const filled = computed(() => {
  const card = props.card
  if (!card) {
    return []
  }
  return [
    card.birthday_month && 'profile.sections.birthday',
    (SIZE_KEYS.some((key) => card.sizes?.[key]) ||
      card.sizes?.custom?.length) &&
      'profile.sizes.title',
    (LIKE_KEYS.some((key) => card.likes?.[key]?.length) || card.likes_note) &&
      'profile.likes.title',
    (card.dislikes?.length || card.dislikes_note) && 'profile.dislikes.title',
  ].filter(Boolean) as string[]
})

const action = computed(() => {
  if (props.card) {
    return {
      label: t('profile.preview'),
      icon: 'ic:outline-visibility',
      handler: () => emit('preview'),
    }
  }
  return {
    label: t('profile.fill'),
    icon: 'ic:round-plus',
    handler: () => emit('edit'),
  }
})
const menu = computed<ActionMenuItem[]>(() => [
  {
    label: t('global.edit'),
    icon: 'ic:outline-edit',
    hidden: !props.card,
    handler: () => emit('edit'),
  },
  {
    label: t('global.remove'),
    icon: 'ic:outline-delete-forever',
    danger: true,
    hidden: !props.card || props.own,
    handler: () => emit('remove'),
  },
])
</script>
<template>
  <Tile
    :title="title"
    :action="action"
    :menu="menu"
    :class="itemColor(colorIndex ?? 0)"
    @open="$emit('edit')"
  >
    <template #avatar>
      <span
        :class="[
          'flex items-center justify-center w-12 h-12 shrink-0 bg-white',
          'border-2 border-ink rounded-full font-display font-bold text-lg',
        ]"
        aria-hidden="true"
      >
        {{ (title || '?').trim().charAt(0).toUpperCase() }}
      </span>
    </template>
    <template #kicker>
      <p class="text-sm font-bold text-ink-soft">
        {{ $t(own ? 'profile.mine' : 'profile.forWhom') }}
      </p>
    </template>
    <template #meta>
      <span
        v-if="card"
        :class="[
          'badge mt-1.5 text-xs',
          card.public ? 'bg-ink text-white' : 'bg-white',
        ]"
      >
        <Icon
          :name="card.public ? 'ic:outline-visibility' : 'ic:outline-lock'"
          size="14"
        />
        {{ $t(card.public ? 'profile.badgeOn' : 'profile.badgeOff') }}
      </span>
    </template>
    <p class="mt-3 text-sm font-semibold">
      <template v-if="filled.length">
        {{ filled.map((key) => $t(key)).join(' · ') }}
      </template>
      <template v-else>{{ $t('profile.emptyCard') }}</template>
    </p>
  </Tile>
</template>
