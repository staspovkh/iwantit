<script setup lang="ts">
import type { WishlistItem } from '~/types/entities'
const { checkReservation } = useReservation()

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
}>()

const reservedByMe = computed(() => checkReservation(props.item.id))
const reservedByOther = computed(
  () => Boolean(props.item.reserve) && !reservedByMe.value,
)
const price = computed(() => formatPrice(props.item.price, props.item.currency))
</script>
<template>
  <Modal :open="open" medium sticky @close="$emit('close')">
    <div class="md:grid md:grid-cols-2 -mx-4 -mb-4 -mt-14 text-base">
      <div class="relative aspect-square md:aspect-auto md:flex">
        <Image class="w-full" :src="item.picture?.[0]" alt="" />
        <WishlistItemStatus :item="item" class="absolute top-3 left-3" />
      </div>
      <div class="md:flex flex-col p-5 text-sm">
        <div>
          <p
            v-if="item.brand"
            class="text-xs uppercase tracking-wide text-black/50"
          >
            {{ item.brand }}
          </p>
          <h1 class="font-bold text-lg/6 mr-8">{{ item.name }}</h1>
          <p v-if="price" class="mt-2 text-base font-bold">{{ price }}</p>
          <WishlistItemLevel :item="item" with-label class="mt-3 !px-0" />
          <p v-if="item.description" class="mt-3 text-black/60">
            {{ item.description }}
          </p>
          <p
            v-if="!actions && reservedByOther && !item.completed"
            class="mt-3 text-orange-700"
          >
            {{ $t('item.reservedByOther') }}
          </p>
        </div>
        <div class="grid gap-2 mt-auto pt-6">
          <template v-if="actions">
            <Action button secondary @click="$emit('edit')">
              <Icon name="ic:outline-edit" />
              {{ $t('global.edit') }}
            </Action>
          </template>
          <template v-else-if="!item.completed">
            <Action
              v-if="!item.reserve"
              button
              secondary
              @click="$emit('reserve', true)"
            >
              {{ $t('global.reserve') }}
            </Action>
            <Action
              v-else-if="reservedByMe"
              button
              secondary
              @click="$emit('reserve', false)"
            >
              {{ $t('global.unreserve') }}
            </Action>
          </template>
          <Action
            v-if="item.link"
            :to="item.link"
            button
            :secondary="actions || reservedByOther || Boolean(item.completed)"
          >
            {{
              $t(
                actions || reservedByOther || item.completed
                  ? 'global.toShop'
                  : 'global.buy',
              )
            }}
            <Icon name="ic:outline-open-in-new" />
          </Action>
        </div>
      </div>
    </div>
  </Modal>
</template>
