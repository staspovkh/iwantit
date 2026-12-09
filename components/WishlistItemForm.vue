<script setup lang="ts">
import type { WishlistItem } from '~/types/entities'

// Field order is the form order: the essentials first, the rest under
// "More details" (see `moreFields`)
const defaultModel = {
  link: '',
  name: '',
  price: '',
  currency: 'UAH',
  description: '',
  picture: '',
  brand: '',
  tag: [],
  level: '0',
}
const moreFields = ['description', 'picture', 'brand', 'tag', 'level']

const item2Form = (item?: Partial<WishlistItem>) => {
  const result = entityToForm<Omit<WishlistItem, 'id'>>(item)
  if (item?.picture) {
    result.picture = item.picture[0] || ''
  }
  if (typeof result.currency === 'string') {
    result.currency = result.currency.toUpperCase() || 'UAH'
  }
  return result
}

const emit = defineEmits<{ submitted: [Partial<WishlistItem>] }>()
const props = defineProps<{ item?: WishlistItem; submitting?: boolean }>()

const { model, updateModel } = useEntityForm<typeof defaultModel>(
  defaultModel,
  computed(() => item2Form(props.item)),
)
const { tags, getTags } = useTags()

const fieldsExt = computed(() => ({
  tag: {
    options: tags.value.map((tag) => ({
      label: tag.name ?? tag.id,
      value: tag.name ?? tag.id,
    })),
  },
}))

const itemLoading = ref(false)
const parseError = ref(false)

const looksLikeUrl = (value: string) =>
  /^https?:\/\/\S+\.\S+/i.test(value.trim())

const updateModelFromUrl = async (url: string) => {
  if (!looksLikeUrl(url)) {
    return
  }
  itemLoading.value = true
  parseError.value = false
  const item = await parseWishlistItem(url.trim())
  if (item.name || item.picture?.length) {
    updateModel(item2Form(item))
  } else {
    parseError.value = true
  }
  itemLoading.value = false
}

// Fill the form right after a link is pasted (a jump of many characters at
// once), so the parse button is only needed to retry
watch(
  () => model.link,
  (link, previous) => {
    parseError.value = false
    if (
      looksLikeUrl(link) &&
      link !== props.item?.link &&
      Math.abs(link.length - (previous?.length ?? 0)) > 8 &&
      !itemLoading.value
    ) {
      updateModelFromUrl(link)
    }
  },
)

const previewItem = computed<WishlistItem>(() => ({
  ...props.item,
  id: props.item?.id ?? 'preview',
  name: model.name,
  description: model.description,
  picture: model.picture ? [model.picture] : [],
  price: model.price
    ? Number(String(model.price).replace(',', '.'))
    : undefined,
  currency: model.currency,
  brand: model.brand,
  link: model.link,
  level: model.level ? Number(model.level) : undefined,
  tag: model.tag,
}))

const submitForm = (data: typeof defaultModel) => {
  const formData = {
    ...data,
    picture: data.picture ? [data.picture] : undefined,
    price: data.price
      ? Number(String(data.price).replace(',', '.'))
      : undefined,
    level: data.level ? Number(data.level) : undefined,
  }
  emit('submitted', formData)
}

onMounted(() => {
  getTags()
})
</script>
<template>
  <div class="md:grid md:grid-cols-[1fr_16rem] md:items-start md:gap-6">
    <WishlistItemPreview
      class="w-44 mx-auto mb-6 md:w-auto md:mx-0 md:mb-0 md:sticky md:top-16 md:order-last"
      :item="previewItem"
      :loading="itemLoading"
    />
    <p
      v-if="parseError"
      role="alert"
      class="md:col-span-2 mb-6 p-3 rounded-lg bg-orange-50 text-sm text-orange-900"
    >
      {{ $t('errors.parse') }}
    </p>
    <Form
      :class="[
        'transition-opacity duration-300',
        {
          'opacity-30 pointer-events-none': itemLoading,
        },
      ]"
      :model="model"
      :fields-ext="fieldsExt"
      :more="moreFields"
      :submitting="submitting"
      sticky-button
      name="wishlist-item"
      button-label="global.save"
      @submitted="submitForm($event as typeof defaultModel)"
    >
      <template #link-action>
        <Action
          class="shrink-0 text-sm font-semibold whitespace-nowrap"
          icon="ic:outline-auto-fix-high"
          :disabled="!model.link"
          @click="updateModelFromUrl(model.link)"
        >
          <span class="hidden sm:inline">{{ $t('forms.link.parse') }}</span>
          <span class="sr-only sm:hidden">{{ $t('forms.link.parse') }}</span>
        </Action>
      </template>
    </Form>
  </div>
</template>
