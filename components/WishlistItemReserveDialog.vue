<script setup lang="ts">
import type { WishlistItem } from '~/types/entities'

const emit = defineEmits<{
  close: []
  confirm: [{ reserve_message?: string }]
}>()
const props = defineProps<{
  item?: WishlistItem
  loading?: boolean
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
      <p class="text-sm">
        {{ $t('reserve.text', { name: item.name }) }}
      </p>
      <label class="grid gap-2">
        <span class="font-bold text-sm">{{ $t('reserve.name') }}</span>
        <input
          v-model="name"
          :class="[
            'w-full px-3 py-2.5 border',
            'rounded-lg border-black/30 focus:border-black/70 outline-none',
          ]"
          maxlength="60"
          autocomplete="name"
        />
      </label>
      <label class="grid gap-2">
        <span class="font-bold text-sm">{{ $t('reserve.message') }}</span>
        <textarea
          v-model="message"
          :class="[
            'w-full h-20 px-3 py-2.5 border',
            'rounded-lg border-black/30 focus:border-black/70 outline-none',
          ]"
          maxlength="300"
        />
      </label>
      <p v-if="!user" class="text-xs text-black/60">
        {{ $t('reserve.guestNote') }}
      </p>
      <Action button type="submit" :disabled="loading">
        <Icon
          v-if="loading"
          name="ic:baseline-autorenew"
          class="animate-spin"
        />
        {{ $t('reserve.confirm') }}
      </Action>
    </form>
  </Modal>
</template>
