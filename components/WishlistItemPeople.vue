<script setup lang="ts">
import type { WishlistItem } from '~/types/entities'
import type { ItemShare } from '~/utils/itemShares'

// Who already took a part of a wish: names and comments, so guests can agree
// on who buys. Folded by default, the list can be long
const props = defineProps<{ item: WishlistItem; shares: ItemShare[] }>()

const kind = computed(() => giftKind(props.item))
const { t } = useI18n()
const part = (share: ItemShare) => {
  if (kind.value !== 'group') {
    const count = share.quantity
    return t(`shares.pieces.${pluralIndex(count)}`, { count })
  }
  return share.amount
    ? formatPrice(share.amount, props.item.currency)
    : t('shares.chipsIn')
}
</script>
<template>
  <details v-if="shares.length" class="group">
    <summary
      :class="[
        'flex items-center gap-2 px-3.5 py-2.5 bg-bg border-2 border-ink rounded-[14px]',
        'text-sm font-bold cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden',
        'group-open:rounded-b-none hover:bg-bg-deep',
      ]"
    >
      <Icon name="ic:outline-group" size="18" />
      <span class="flex-1">
        {{
          $t(kind === 'group' ? 'shares.peopleGroup' : 'shares.peopleMany', {
            count: shares.length,
          })
        }}
      </span>
      <Icon
        name="ic:baseline-keyboard-arrow-down"
        size="20"
        class="transition-transform group-open:rotate-180"
      />
    </summary>
    <ul
      class="grid max-h-56 overflow-y-auto border-2 border-t-0 border-ink rounded-b-[14px] divide-y-2 divide-bg"
    >
      <li
        v-for="share in shares"
        :key="share.id"
        class="px-3.5 py-2.5 text-sm break-words"
      >
        <span class="font-bold">
          {{ share.message || $t('shares.someone') }}
        </span>
        <span class="text-ink-muted"> · {{ part(share) }}</span>
        <span v-if="share.mine" class="font-bold text-accent">
          · {{ $t('shares.you') }}
        </span>
      </li>
    </ul>
  </details>
</template>
