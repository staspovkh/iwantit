<script setup lang="ts">
import type { WishlistItem } from '~/types/entities'

const emit = defineEmits<{
  close: []
  confirm: [{ reserve_message?: string }]
}>()
const props = defineProps<{
  item?: WishlistItem
  loading?: boolean
  index?: number
}>()

const { user } = useUser()
const name = ref('')
const message = ref('')

watch(
  () => props.item,
  () => {
    name.value = user.value?.name ?? ''
    message.value = ''
  },
)

// There is no separate column for the guest's name, so it goes into the
// reservation message together with the note
const submit = () => {
  const reserveMessage = [name.value.trim(), message.value.trim()]
    .filter(Boolean)
    .join(': ')
  emit('confirm', { reserve_message: reserveMessage || undefined })
}
</script>
<template>
  <Modal :open="Boolean(item)" title="reserve.title" @close="$emit('close')">
    <form v-if="item" class="grid gap-5" @submit.prevent="submit()">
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
      <p class="text-ink-muted">{{ $t('reserve.text') }}</p>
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
        <Action button type="submit" class="w-full" :disabled="loading">
          <Icon
            v-if="loading"
            name="ic:baseline-autorenew"
            class="animate-spin"
          />
          {{ $t('reserve.confirm') }}
        </Action>
      </ModalFooter>
    </form>
  </Modal>
</template>
