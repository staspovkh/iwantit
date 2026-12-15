<script setup lang="ts">
import type { WishlistItem } from '~/types/entities'
const { checkReservation, sharesOf } = useReservation()

defineEmits<{
  close: []
  remove: []
  edit: []
  complete: [boolean]
  reserve: [boolean]
}>()
const props = defineProps<{
  item: WishlistItem
  open?: boolean
  actions?: boolean
  // Position in the grid, for the same picture colour as the tile
  index?: number
  // The owner keeps the surprise: no counts, no names
  hideShares?: boolean
}>()

const reservedByMe = computed(() => checkReservation(props.item.id))
const reservedByOther = computed(
  () => Boolean(props.item.reserve) && !reservedByMe.value,
)
const price = computed(() => formatPrice(props.item.price, props.item.currency))
const kicker = computed(() =>
  [shopName(props.item.link), props.item.brand].filter(Boolean).join(' · '),
)
const taken = computed(
  () => !props.actions && reservedByOther.value && !props.item.completed,
)

// Wishes with several gifts (utils/itemShares.ts), as on the tile
const kind = computed(() => giftKind(props.item))
const shares = computed(() => takesShares(props.item))
// One part per guest, as with a one-gift wish: to change it, cancel and
// reserve again
const canReserve = computed(() => !props.item.reserve && !reservedByMe.value)
const reserveLabel = computed(() =>
  kind.value === 'group' ? 'shares.join' : 'global.reserve',
)
const unreserveLabel = computed(() =>
  kind.value === 'group' ? 'shares.leave' : 'global.unreserve',
)
const takenLabel = computed(() =>
  shares.value
    ? kind.value === 'group'
      ? 'shares.fullGroup'
      : 'shares.fullMany'
    : 'item.reservedByOther',
)
// Who already took a part: names and comments, so guests can agree
const people = computed(() =>
  shares.value && !props.hideShares ? sharesOf(props.item.id) : [],
)
</script>
<template>
  <Modal :open="open" medium bare @close="$emit('close')">
    <div class="md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div class="p-4 pt-6 md:p-6">
        <div
          :class="[
            'relative aspect-square border-2 border-ink rounded-[22px]',
            itemColor(index),
          ]"
        >
          <div class="absolute inset-0 overflow-hidden rounded-[20px]">
            <ItemPicture
              :picture="item.picture"
              :remove-background="item.picture_remove_background"
              :name="item.name"
              :seed="item.id"
              :dimmed="Boolean(taken || item.completed)"
              whole
              :width="360"
              original
              icon-class="w-1/2 max-w-[120px] h-auto"
            />
          </div>
          <span
            v-if="(item.level ?? 0) > 0"
            :class="[
              'absolute -top-3 -left-2 -rotate-6 inline-flex items-center gap-1 px-3 py-1 border-2 border-ink',
              'rounded-[12px] shadow-pop-sm text-sm font-extrabold',
              item.level === 2 ? 'bg-pink' : 'bg-paper',
            ]"
          >
            {{ $t(item.level === 2 ? 'item.sticker' : 'item.stickerWant') }}
          </span>
          <WishlistItemStatus
            v-if="actions || reservedByMe || item.completed || taken"
            :item="item"
            class="absolute bottom-3 left-3"
          />
        </div>
      </div>
      <div class="flex flex-col px-5 pb-6 md:pl-2 md:pr-8 md:py-8">
        <p
          v-if="kicker"
          class="text-xs font-bold uppercase tracking-wide text-ink-muted"
        >
          {{ kicker }}
        </p>
        <h2
          class="mt-1 font-display font-bold text-2xl/8 md:text-[30px]/10 md:pr-6 break-words"
        >
          {{ item.name }}
        </h2>
        <div class="flex flex-wrap items-center gap-x-5 gap-y-3 mt-4">
          <span
            v-if="price"
            :class="[
              'px-4 py-1.5 bg-mint border-2 border-ink rounded-[14px] shadow-pop-sm -rotate-2',
              'font-display font-bold text-xl md:text-2xl',
            ]"
          >
            {{ price }}
          </span>
          <WishlistItemLevel :item="item" with-label />
        </div>
        <p
          v-if="item.description"
          class="mt-5 text-ink-soft whitespace-pre-line"
        >
          {{ item.description }}
        </p>
        <div v-if="item.tag?.length" class="flex flex-wrap gap-2 mt-5">
          <span
            v-for="tag in item.tag"
            :key="tag"
            class="px-3 py-1 bg-bg border-2 border-ink rounded-[10px] text-sm font-bold"
          >
            {{ tag }}
          </span>
        </div>
        <p
          v-if="taken"
          class="mt-5 px-4 py-3 bg-bg-deep border-2 border-ink rounded-[14px] font-bold"
        >
          {{ $t(takenLabel) }}
        </p>
        <WishlistItemShares
          v-if="shares && !item.completed"
          :item="item"
          :progress="!hideShares"
          large
          class="mt-5"
        />
        <WishlistItemPeople :item="item" :shares="people" class="mt-4" />
        <div class="grid gap-3 mt-auto pt-7 sm:grid-flow-col sm:auto-cols-fr">
          <template v-if="actions">
            <Action button secondary @click="$emit('edit')">
              <Icon name="ic:outline-edit" />
              {{ $t('global.edit') }}
            </Action>
          </template>
          <template v-else-if="!item.completed">
            <Action v-if="canReserve" button @click="$emit('reserve', true)">
              {{ $t(reserveLabel) }}
            </Action>
            <Action
              v-else-if="reservedByMe"
              button
              secondary
              @click="$emit('reserve', false)"
            >
              {{ $t(unreserveLabel) }}
            </Action>
          </template>
          <Action v-if="item.link" :to="item.link" button secondary>
            {{ $t('global.toShop') }}
            <Icon name="ic:outline-open-in-new" />
          </Action>
        </div>
        <p
          v-if="!actions && !item.completed && canReserve"
          class="mt-3 text-sm text-ink-muted"
        >
          {{ $t('item.reserveNote') }}
        </p>
      </div>
    </div>
  </Modal>
</template>
