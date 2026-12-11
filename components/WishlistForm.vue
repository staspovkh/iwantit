<script setup lang="ts">
import type { Wishlist } from '~/types/entities'

const defaultModel = {
  name: '',
  slug: '',
  public: false,
  // Questionnaire shown in the list: 'self', a card id or 'none'
  profile: 'self',
}

type WishlistFormResult = Omit<typeof defaultModel, 'profile'> & {
  profile_card: string | null
  show_profile: boolean
}

const emit = defineEmits<{ submitted: [WishlistFormResult] }>()
const props = defineProps<{ wishlist?: Wishlist; submitting?: boolean }>()
const { t } = useI18n()
const { otherCards, getProfile } = useProfile()

onMounted(() => getProfile())

const listProfile = (wishlist?: Wishlist) => {
  if (!wishlist) {
    return 'self'
  }
  if (wishlist.show_profile === false) {
    return 'none'
  }
  return wishlist.profile_card || 'self'
}

const formData = computed(() => {
  if (!props.wishlist) {
    return undefined
  }
  const data = entityToForm<Omit<Wishlist, 'id'>>(props.wishlist)
  return { ...data, profile: listProfile(props.wishlist) }
})
const { model } = useEntityForm<typeof defaultModel>(defaultModel, formData)

const profileOptions = computed(() => [
  { value: 'self', label: t('profile.listOptions.self') },
  ...otherCards.value.map((card) => ({
    value: card.id,
    label: card.name || '?',
  })),
  { value: 'none', label: t('profile.listOptions.none') },
])

const submitForm = (data: unknown) => {
  const { profile, ...rest } = data as typeof defaultModel
  emit('submitted', {
    ...rest,
    profile_card: profile === 'self' || profile === 'none' ? null : profile,
    show_profile: profile !== 'none',
  })
}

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
      :fields-ext="{ profile: { options: profileOptions } }"
      :submitting="submitting"
      button-label="global.save"
      @submitted="submitForm"
    >
      <template v-if="linkPreview" #slug-after>
        <p class="-mt-2 mb-4 text-sm text-ink-muted break-all">
          {{ $t('forms.slug.preview') }}
          <span class="font-bold text-ink">{{ linkPreview }}</span>
        </p>
      </template>
      <template #profile-after>
        <p class="-mt-2 text-sm text-ink-muted">
          {{ $t('profile.listOptions.caption') }}
          <NuxtLink to="/my/profiles" class="font-bold text-accent underline">
            {{ $t('profile.listOptions.manage') }}
          </NuxtLink>
        </p>
      </template>
    </Form>
  </div>
</template>
