<script setup lang="ts">
import type { WishlistItem } from '~/types/entities'

const emit = defineEmits<{
  close: []
  confirm: [{ reserve_message?: string; quantity?: number; amount?: number }]
}>()
const props = defineProps<{
  item?: WishlistItem
  loading?: boolean
  index?: number
  // The wish is being read again: it may have been taken meanwhile
  checking?: boolean
  // It was: nothing left to reserve
  gone?: boolean
  // It changed (fewer pieces left): ask to check and try again
  changed?: boolean
}>()

const { user } = useUser()
const { sharesOf } = useReservation()
const name = ref('')
const message = ref('')
// A wish with pieces: how many to take; a group gift: how much to chip in
const quantity = ref(1)
const amount = ref('')

const kind = computed(() => giftKind(props.item))
const maxPieces = computed(() => Math.min(piecesLeft(props.item), 99))
const amountValid = computed(
  () => !amount.value || /^\d+([.,]\d{1,2})?$/.test(amount.value.trim()),
)

// A fresh copy of the same wish keeps what the guest typed
watch(
  () => props.item?.id,
  () => {
    name.value = user.value?.name ?? ''
    message.value = ''
    quantity.value = 1
    amount.value = ''
  },
)

// Fewer pieces left than chosen: take what is there
watch(maxPieces, (max) => {
  quantity.value = Math.max(Math.min(quantity.value, max), 1)
})

const people = computed(() =>
  props.item && kind.value !== 'one' ? sharesOf(props.item.id) : [],
)
const goneKey = computed(() =>
  props.item?.completed ? 'completed' : kind.value,
)

const currencySigns: Record<string, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  PLN: 'zł',
}
const currencyLabel = computed(
  () => currencySigns[(props.item?.currency ?? '').toUpperCase()] ?? 'грн',
)

const step = (by: number) => {
  quantity.value = Math.min(Math.max(quantity.value + by, 1), maxPieces.value)
}

// Texts by the kind of wish: reserve.*, reserve.many.*, reserve.group.*
const text = (key: string) =>
  kind.value === 'one' ? `reserve.${key}` : `reserve.${kind.value}.${key}`

// There is no separate column for the guest's name, so it goes into the
// reservation message together with the note
const submit = () => {
  const reserveMessage = [name.value.trim(), message.value.trim()]
    .filter(Boolean)
    .join(': ')
  if (!amountValid.value) {
    return
  }
  emit('confirm', {
    reserve_message: reserveMessage || undefined,
    quantity: kind.value === 'many' ? quantity.value : undefined,
    amount:
      kind.value === 'group' && amount.value.trim()
        ? Number(amount.value.trim().replace(',', '.'))
        : undefined,
  })
}
</script>
<template>
  <Modal :open="Boolean(item)" :title="text('title')" @close="$emit('close')">
    <div
      v-if="item && gone"
      class="grid gap-5 text-center justify-items-center"
    >
      <span
        :class="[
          'flex items-center justify-center w-20 h-20 mt-2 bg-peach',
          'border-2 border-ink rounded-[24px] shadow-pop -rotate-6',
        ]"
        aria-hidden="true"
      >
        <Icon name="ic:outline-hourglass-bottom" size="44" />
      </span>
      <p role="alert" class="font-display font-bold text-2xl">
        {{ $t(`reserve.gone.${goneKey}.title`) }}
      </p>
      <p class="text-ink-muted">
        {{ $t(`reserve.gone.${goneKey}.text`, { name: item.name }) }}
      </p>
      <WishlistItemPeople
        v-if="people.length"
        :item="item"
        :shares="people"
        class="w-full text-left"
      />
      <ModalFooter>
        <Action button class="w-full" @click="$emit('close')">
          {{ $t('reserve.gone.back') }}
        </Action>
      </ModalFooter>
    </div>
    <form v-else-if="item" class="grid gap-5" @submit.prevent="submit()">
      <div
        class="flex items-center gap-3 p-2.5 pr-4 bg-bg border-2 border-ink rounded-[18px]"
      >
        <span
          :class="[
            'w-16 h-16 shrink-0 border-2 border-ink rounded-[12px] overflow-hidden',
            itemColor(index),
          ]"
        >
          <ItemPicture
            :picture="item.picture"
            :remove-background="item.picture_remove_background"
            :name="item.name"
            :seed="item.id"
            pad-class="p-1"
            :width="160"
            icon-class="w-9 h-9"
          />
        </span>
        <span class="min-w-0">
          <span class="block font-bold line-clamp-2">{{ item.name }}</span>
          <span
            v-if="formatPrice(item.price, item.currency)"
            class="block mt-0.5 font-display font-bold"
          >
            {{ formatPrice(item.price, item.currency) }}
          </span>
        </span>
      </div>
      <p
        v-if="changed"
        role="alert"
        class="px-4 py-3 bg-peach/40 border-2 border-ink rounded-[14px] font-semibold"
      >
        {{ $t('reserve.changed') }}
      </p>
      <WishlistItemShares v-if="kind !== 'one'" :item="item" progress large />
      <WishlistItemPeople v-if="people.length" :item="item" :shares="people" />
      <p class="text-ink-muted">{{ $t(text('text')) }}</p>
      <div v-if="kind === 'many'" class="block">
        <span class="field-label">{{ $t('reserve.many.quantity') }}</span>
        <div class="flex items-center gap-3">
          <button
            type="button"
            class="btn-sun btn-sm !w-11 !h-11 !p-0"
            :disabled="quantity <= 1"
            :aria-label="$t('reserve.many.less')"
            @click="step(-1)"
          >
            <Icon name="ic:round-remove" size="20" />
          </button>
          <output
            class="min-w-10 text-center font-display font-bold text-2xl"
            aria-live="polite"
          >
            {{ quantity }}
          </output>
          <button
            type="button"
            class="btn-sun btn-sm !w-11 !h-11 !p-0"
            :disabled="quantity >= maxPieces"
            :aria-label="$t('reserve.many.more')"
            @click="step(1)"
          >
            <Icon name="ic:round-add" size="20" />
          </button>
        </div>
      </div>
      <label v-if="kind === 'group'" class="block">
        <span class="field-label">
          {{ $t('reserve.group.amount', { currency: currencyLabel }) }}
        </span>
        <input
          v-model="amount"
          class="field-input"
          inputmode="decimal"
          maxlength="10"
          :aria-invalid="!amountValid"
        />
      </label>
      <label class="block">
        <span class="field-label">{{ $t('reserve.name') }}</span>
        <input
          v-model="name"
          class="field-input"
          maxlength="60"
          autocomplete="name"
        />
      </label>
      <label class="block">
        <span class="field-label">{{ $t('reserve.message') }}</span>
        <textarea
          v-model="message"
          class="field-input h-24 resize-none"
          maxlength="300"
        />
      </label>
      <p v-if="!user" class="text-sm text-ink-muted">
        {{ $t('reserve.guestNote') }}
      </p>
      <ModalFooter>
        <Action
          button
          type="submit"
          class="w-full"
          :disabled="loading || checking || !amountValid"
          :loading="loading || checking"
        >
          {{ $t(text('confirm')) }}
        </Action>
      </ModalFooter>
    </form>
  </Modal>
</template>
