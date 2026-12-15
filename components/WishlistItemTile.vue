<script setup lang="ts">
import type { ActionMenuItem } from '~/types'
import type { WishlistItem } from '~/types/entities'

const emit = defineEmits<{
  details: []
  remove: []
  edit: []
  complete: [boolean]
  reserve: [boolean]
}>()
const props = defineProps<{
  item: WishlistItem
  // The viewer owns the list: owner actions instead of reserve buttons
  actions?: boolean
  // First row: the first two pictures are fetched first, the row eagerly
  preload?: boolean
  eager?: boolean
  preview?: boolean
  // Position in the grid: picks the picture's background colour
  index?: number
}>()

const { t } = useI18n()
const { checkReservation } = useReservation()

const reservedByMe = computed(() => checkReservation(props.item.id))
const reservedByOther = computed(
  () => Boolean(props.item.reserve) && !reservedByMe.value,
)
const price = computed(() => formatPrice(props.item.price, props.item.currency))
const shop = computed(() => shopName(props.item.link))
const color = computed(() => itemColor(props.index))
// Someone else is giving it: a guest sees it as taken
const taken = computed(
  () => !props.actions && reservedByOther.value && !props.item.completed,
)
const dimmed = computed(() => Boolean(props.item.completed) || taken.value)

// Wishes with several gifts (utils/itemShares.ts)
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

const menuItems = computed<ActionMenuItem[]>(() =>
  [
    {
      label: t('global.edit'),
      icon: 'ic:outline-edit',
      handler: () => emit('edit'),
    },
    {
      label: t(props.item.completed ? 'item.uncomplete' : 'item.complete'),
      icon: props.item.completed
        ? 'ic:outline-undo'
        : 'ic:outline-check-circle',
      handler: () => emit('complete', !props.item.completed),
    },
    {
      label: t(shares.value ? 'shares.clearAll' : 'global.unreserve'),
      icon: 'ic:baseline-undo',
      hidden: !props.item.reserve && !props.item.reserved_quantity,
      handler: () => emit('reserve', false),
    },
    {
      label: t('global.remove'),
      icon: 'ic:outline-delete-forever',
      danger: true,
      handler: () => emit('remove'),
    },
  ].filter((menuItem) => !menuItem.hidden),
)
</script>
<template>
  <article
    :class="[
      'relative flex flex-col h-full p-2 sm:p-3 bg-paper border-2 border-ink',
      'rounded-[20px] sm:rounded-[24px] shadow-pop',
    ]"
  >
    <div class="relative">
      <button
        type="button"
        :class="[
          'block w-full aspect-square overflow-hidden cursor-pointer',
          'rounded-[14px] sm:rounded-[16px] border-2 border-ink',
          color,
        ]"
        :aria-label="item.name ?? undefined"
        tabindex="-1"
        @click="$emit('details')"
      >
        <ItemPicture
          :picture="item.picture"
          :remove-background="item.picture_remove_background"
          :name="item.name"
          :seed="item.id"
          :dimmed="dimmed"
          :preload="preload"
          :eager="eager"
          :width="360"
        />
      </button>
      <span
        v-if="(item.level ?? 0) > 0 && !dimmed"
        :class="[
          'absolute -top-2 -left-1.5 sm:-top-3 sm:-left-2 pointer-events-none',
          'inline-flex items-center border-2 border-ink rounded-[10px]',
          item.level === 2
            ? 'bg-pink -rotate-6 px-2.5 py-1 sm:px-3 text-xs sm:text-sm font-extrabold shadow-pop-sm'
            : 'bg-paper -rotate-3 px-2 py-0.5 sm:px-2.5 text-[11px] sm:text-xs font-bold shadow-pop-xs',
        ]"
      >
        {{ $t(item.level === 2 ? 'item.sticker' : 'item.stickerWant') }}
      </span>
      <div
        v-if="taken"
        :class="[
          'absolute inset-0 flex items-center justify-center p-2',
          'rounded-[14px] sm:rounded-[16px] bg-night/55 pointer-events-none',
        ]"
      >
        <span
          class="px-3 py-1.5 bg-paper border-2 border-ink rounded-full text-xs sm:text-sm font-extrabold text-center"
        >
          {{ $t(takenLabel) }}
        </span>
      </div>
      <WishlistItemStatus
        v-else-if="actions || reservedByMe || item.completed"
        :item="item"
        class="absolute bottom-2 left-2"
      />
      <!-- Phones: the shop link sits on the picture, so the reserve button
           gets the whole width of a narrow tile -->
      <Action
        v-if="item.link && !actions && !item.completed && !taken && !preview"
        :to="item.link"
        variant="icon"
        small
        class="sm:!hidden absolute top-2 right-2"
        :title="$t('global.toShop')"
        :aria-label="$t('global.toShop')"
      >
        <Icon name="ic:outline-storefront" size="18" />
      </Action>
      <div v-if="actions && !preview" class="absolute top-2 right-2">
        <ActionMenu :items="menuItems" small />
      </div>
    </div>
    <div class="flex flex-col flex-1 px-0.5 sm:px-1 pt-2.5 sm:pt-3">
      <p
        v-if="shop"
        class="text-[11px] sm:text-xs font-bold uppercase tracking-wide text-ink-muted truncate"
      >
        {{ shop }}
      </p>
      <button
        type="button"
        class="mt-0.5 text-left font-bold text-sm/5 sm:text-[15px]/5 line-clamp-2 cursor-pointer hover:text-accent"
        @click="$emit('details')"
      >
        {{ item.name }}
      </button>
      <p
        v-if="price"
        class="mt-1.5 sm:mt-2 font-display font-bold text-base sm:text-xl"
      >
        {{ price }}
      </p>
      <WishlistItemShares
        v-if="shares && !taken && !item.completed"
        :item="item"
        :progress="!actions || Boolean(item.reserved_quantity)"
        class="mt-1.5"
      />
      <div v-if="!preview && !taken" class="mt-auto pt-2.5 sm:pt-3 flex gap-2">
        <template v-if="!actions && !item.completed">
          <Action
            v-if="canReserve"
            button
            small
            class="flex-1 min-w-0 !px-2 max-sm:!text-[13px]"
            @click="$emit('reserve', true)"
          >
            {{ $t(reserveLabel) }}
          </Action>
          <Action
            v-else-if="reservedByMe"
            button
            secondary
            small
            class="flex-1 min-w-0 !px-2 max-sm:!text-[13px]"
            @click="$emit('reserve', false)"
          >
            {{ $t(unreserveLabel) }}
          </Action>
        </template>
        <Action
          v-if="item.link && !actions && !item.completed"
          :to="item.link"
          variant="icon"
          class="max-sm:!hidden"
          :title="$t('global.toShop')"
          :aria-label="$t('global.toShop')"
        >
          <Icon name="ic:outline-storefront" size="20" />
        </Action>
        <Action
          v-else-if="item.link"
          :to="item.link"
          button
          secondary
          small
          class="flex-1 min-w-0 !px-2 max-sm:!text-[13px]"
        >
          {{ $t('global.toShop') }}
          <Icon name="ic:outline-open-in-new" size="16" />
        </Action>
      </div>
    </div>
  </article>
</template>
