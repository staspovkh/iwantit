<script setup lang="ts">
import type { Wishlist } from '~/types/entities'

const defaultModel = {
  name: '',
  slug: '',
  public: false,
}

const emit = defineEmits<{ submitted: [typeof defaultModel] }>()
const props = defineProps<{ wishlist?: Wishlist; submitting?: boolean }>()

const { model, submitForm } = useEntityForm<typeof defaultModel>(
  defaultModel,
  computed(() => entityToForm<Omit<Wishlist, 'id'>>(props.wishlist)),
  emit,
)

// Full link the list will have, shown live while the address is typed
const host = useRequestURL().host
const linkPreview = computed(() => {
  const path = model.slug || props.wishlist?.slug || props.wishlist?.id
  return path ? `${host}/${path}` : ''
})
</script>
<template>
  <div>
    <Form
      name="wishlist"
      :model="model"
      :submitting="submitting"
      button-label="global.save"
      @submitted="submitForm"
    />
    <p v-if="linkPreview" class="mt-4 text-sm text-black/60 break-all">
      {{ $t('forms.slug.preview') }}
      <span class="font-semibold text-main">{{ linkPreview }}</span>
    </p>
  </div>
</template>
