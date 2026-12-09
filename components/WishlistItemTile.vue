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
  preload?: boolean
  preview?: boolean
}>()

const { t } = useI18n()
const { checkReservation } = useReservation()

const reservedByMe = computed(() => checkReservation(props.item.id))
const reservedByOther = computed(
  () => Boolean(props.item.reserve) && !reservedByMe.value,
)
const price = computed(() => formatPrice(props.item.price, props.item.currency))

const menuItems = computed<ActionMenuItem[]>(() => [
  {
    label: t('global.edit'),
    icon: 'ic:outline-edit',
    handler: () => emit('edit'),
  },
  {
    label: t(props.item.completed ? 'item.uncomplete' : 'item.complete'),
    icon: props.item.completed ? 'ic:outline-undo' : 'ic:outline-check-circle',
    handler: () => emit('complete', !props.item.completed),
  },
  ...(props.item.reserve
    ? [
      {
        label: t('global.unreserve'),
        icon: 'ic:baseline-undo',
        handler: () => emit('reserve', false),
      },
    ]
    : []),
  {
    label: t('global.remove'),
    icon: 'ic:outline-delete-forever',
    danger: true,
    handler: () => emit('remove'),
  },
])
</script>
<template>
  <Tile
    :title="item.name"
    :image="item.picture?.[0]"
    :preload="preload"
    :disabled="Boolean(item.completed || item.reserve)"
    @details="$emit('details')"
  >
    <template #image>
      <WishlistItemStatus :item="item" class="absolute top-2 left-2" />
      <WishlistItemLevel :item="item" class="absolute bottom-2 right-2" />
    </template>
    <template v-if="actions && !preview" #actions>
      <ActionMenu :items="menuItems" />
    </template>
    <p v-if="price" class="mt-1 font-bold">{{ price }}</p>
    <p
      v-if="!actions && reservedByOther && !item.completed"
      class="mt-1 text-xs text-orange-700"
    >
      {{ $t('item.reservedByOther') }}
    </p>
    <template v-if="!preview" #footer>
      <div class="grid gap-2 sm:grid-flow-col sm:auto-cols-fr">
        <template v-if="!actions && !item.completed">
          <Action
            v-if="!item.reserve"
            button
            secondary
            small
            @click="$emit('reserve', true)"
          >
            {{ $t('global.reserve') }}
          </Action>
          <Action
            v-else-if="reservedByMe"
            button
            secondary
            small
            @click="$emit('reserve', false)"
          >
            {{ $t('global.unreserve') }}
          </Action>
        </template>
        <Action
          v-if="item.link"
          :to="item.link"
          button
          small
          :secondary="actions || reservedByOther || Boolean(item.completed)"
        >
          {{
            $t(
              actions || reservedByOther || item.completed
                ? 'global.toShop'
                : 'global.buy',
            )
          }}
          <Icon name="ic:outline-open-in-new" size="16" />
        </Action>
      </div>
    </template>
  </Tile>
</template>
