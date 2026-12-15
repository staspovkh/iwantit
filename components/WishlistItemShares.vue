<script setup lang="ts">
import type { WishlistItem } from '~/types/entities'

// How much of a wish with several gifts is taken: «Вільно 2 з 4»,
// «Скинулися 3 · 1 500 з 4 000 грн». Nothing for a one-gift wish
const props = defineProps<{
  item: WishlistItem
  // false: just the kind of wish, no counts (an owner keeping the surprise)
  progress?: boolean
  large?: boolean
}>()

const { myShare } = useReservation()

const kind = computed(() => giftKind(props.item))
const taken = computed(() => props.item.reserved_quantity ?? 0)
const mine = computed(() => myShare(props.item.id))
const currency = computed(() => props.item.currency)

const text = computed(() => {
  const item = props.item
  if (kind.value === 'many') {
    if (unlimited(item)) {
      return props.progress && taken.value
        ? `${tr('shares.unlimited')} · ${tr('shares.taken', taken.value)}`
        : tr('shares.unlimited')
    }
    return props.progress
      ? tr('shares.left', { left: piecesLeft(item), total: item.quantity ?? 1 })
      : tr('shares.needed', { total: item.quantity ?? 1 })
  }
  if (kind.value === 'group') {
    if (!props.progress || !taken.value) {
      return tr('shares.group')
    }
    return tr('shares.joined', taken.value)
  }
  return ''
})

// Group gift with a price: the money promised so far
const amountLine = computed(() => {
  const item = props.item
  if (
    kind.value !== 'group' ||
    !props.progress ||
    !item.price ||
    !taken.value
  ) {
    return ''
  }
  return tr('shares.collected', {
    amount: formatPrice(item.reserved_amount ?? 0, currency.value),
    total: formatPrice(item.price, currency.value),
  })
})
const percent = computed(() => {
  const price = props.item.price ?? 0
  return price > 0
    ? Math.min(100, ((props.item.reserved_amount ?? 0) / price) * 100)
    : 0
})

const mineText = computed(() => {
  if (!mine.value) return ''
  if (kind.value === 'group') {
    const amount = formatPrice(mine.value.amount, currency.value)
    return mine.value.amount
      ? tr('shares.mineAmount', { amount })
      : tr('shares.mineJoined')
  }
  return tr('shares.minePieces', mine.value.quantity)
})

const { t } = useI18n()
// Plural forms go by pluralIndex (utils/format.ts)
function tr(key: string, value?: number | Record<string, unknown>) {
  if (typeof value === 'number') {
    return t(`${key}.${pluralIndex(value)}`, { count: value })
  }
  return t(key, value ?? {})
}
</script>
<template>
  <div
    v-if="text"
    :class="['grid gap-1.5', large ? 'text-sm' : 'text-xs sm:text-[13px]']"
  >
    <p class="flex items-center gap-1.5 font-bold text-ink-soft">
      <Icon
        :name="
          kind === 'group'
            ? 'ic:outline-volunteer-activism'
            : 'ic:outline-layers'
        "
        size="16"
        class="shrink-0"
      />
      <span class="min-w-0">{{ text }}</span>
    </p>
    <template v-if="amountLine">
      <div
        class="h-2.5 bg-bg border-2 border-ink rounded-full overflow-hidden"
        role="progressbar"
        :aria-valuenow="Math.round(percent)"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-label="amountLine"
      >
        <div class="h-full bg-mint" :style="{ width: `${percent}%` }" />
      </div>
      <p class="font-semibold text-ink-muted">{{ amountLine }}</p>
    </template>
    <p v-if="mineText && progress" class="font-bold text-accent">
      {{ mineText }}
    </p>
  </div>
</template>
