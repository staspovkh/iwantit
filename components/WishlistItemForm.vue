<script setup lang="ts">
import type { WishlistItem } from '~/types/entities'

// Field order is the form order: the essentials first, the rest under
// "More details" (see `moreFields`)
const defaultModel = {
  link: '',
  name: '',
  price: '',
  currency: 'UAH',
  level: '0',
  description: '',
  picture: '',
  brand: '',
  tag: [],
}
const moreFields = ['brand', 'description', 'tag', 'picture']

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

const emit = defineEmits<{
  submitted: [Partial<WishlistItem>]
  cancel: []
}>()
const props = defineProps<{
  item?: WishlistItem
  submitting?: boolean
  // Position the item will have in the grid, for the preview colour
  index?: number
  // Rendered outside a modal (the bookmarklet page): no sticky footer
  inline?: boolean
}>()

const formRef = ref<{ ready: boolean }>()
const formId = 'form-wishlist-item'
const stickyFooterClass = [
  'sticky bottom-0 z-10 -mx-5 md:-mx-8 -mb-5 md:-mb-6 mt-2',
  'px-5 md:px-8 py-4 bg-white border-t-2 border-ink/10',
].join(' ')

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
const parsed = ref(false)

const looksLikeUrl = (value: string) =>
  /^https?:\/\/\S+\.\S+/i.test(value.trim())

const updateModelFromUrl = async (url: string) => {
  if (!looksLikeUrl(url)) {
    return
  }
  itemLoading.value = true
  parseError.value = false
  parsed.value = false
  const item = await parseWishlistItem(url.trim())
  if (item.name || item.picture?.length) {
    updateModel(item2Form(item))
    parsed.value = true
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
    parsed.value = false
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
  <div>
    <div
      class="md:grid md:grid-cols-[minmax(0,1fr)_340px] md:items-start md:gap-8"
    >
      <!-- Phones: a compact preview row above the form -->
      <div
        class="md:hidden flex items-center gap-3 mb-5 p-2.5 pr-4 bg-bg border-2 border-ink rounded-[18px]"
        aria-hidden="true"
      >
        <span
          :class="[
            'w-[72px] h-[72px] shrink-0 border-2 border-ink rounded-[12px] overflow-hidden',
            itemColor(index),
            { 'animate-pulse': itemLoading },
          ]"
        >
          <Image
            v-if="previewItem.picture?.[0]"
            class="w-full h-full"
            :src="previewItem.picture[0]"
            alt=""
          />
        </span>
        <span class="min-w-0">
          <span
            class="block text-[11px] font-bold uppercase tracking-wide text-ink-muted"
          >
            {{ $t('item.previewLabel') }}
          </span>
          <span class="block font-bold text-sm/5 line-clamp-2">
            {{ previewItem.name || $t('item.previewEmpty') }}
          </span>
          <span
            v-if="formatPrice(previewItem.price, previewItem.currency)"
            class="block font-display font-bold"
          >
            {{ formatPrice(previewItem.price, previewItem.currency) }}
          </span>
        </span>
      </div>
      <div>
        <p
          v-if="parseError"
          role="alert"
          class="mb-6 px-4 py-3 bg-peach/40 border-2 border-ink rounded-[14px] font-semibold"
        >
          {{ $t('errors.parse') }}
        </p>
        <Form
          :id="formId"
          ref="formRef"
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
          name="wishlist-item"
          @submitted="submitForm($event as typeof defaultModel)"
        >
          <template #link-action>
            <button
              type="button"
              class="btn-sun btn-sm shrink-0 -my-1 -mr-2 !px-3 !py-1.5 whitespace-nowrap"
              :disabled="!model.link"
              :title="$t('forms.link.parse')"
              @click="updateModelFromUrl(model.link)"
            >
              <Icon
                :name="
                  itemLoading
                    ? 'ic:baseline-autorenew'
                    : 'ic:outline-auto-fix-high'
                "
                :class="{ 'animate-spin': itemLoading }"
                size="18"
              />
              <span class="hidden sm:inline">{{ $t('forms.link.parse') }}</span>
              <span class="sr-only sm:hidden">{{
                $t('forms.link.parse')
              }}</span>
            </button>
          </template>
          <template #link-after>
            <p
              v-if="parsed"
              role="status"
              class="flex items-start gap-2 -mt-3 mb-6 font-semibold text-success-text"
            >
              <Icon
                name="ic:round-check-circle"
                size="20"
                class="shrink-0 mt-px"
              />
              {{ $t('item.parsed') }}
            </p>
          </template>
        </Form>
      </div>
      <aside
        class="hidden md:block sticky top-24 p-6 bg-bg border-2 border-ink rounded-[24px]"
      >
        <p
          class="text-xs font-extrabold uppercase tracking-[0.12em] text-ink-muted"
        >
          {{ $t('item.previewLabel') }}
        </p>
        <WishlistItemPreview
          class="mt-4 -rotate-2"
          :item="previewItem"
          :index="index"
          :loading="itemLoading"
        />
        <p class="mt-5 text-sm text-ink-muted">
          {{ $t('item.previewCaption') }}
        </p>
      </aside>
    </div>
    <div
      :class="['flex justify-end gap-3', inline ? 'mt-6' : stickyFooterClass]"
    >
      <Action
        v-if="!inline"
        button
        secondary
        class="max-sm:flex-1"
        @click="$emit('cancel')"
      >
        {{ $t('global.cancel') }}
      </Action>
      <Action
        button
        type="submit"
        :form="formId"
        class="max-sm:flex-1"
        :disabled="!formRef?.ready || submitting"
      >
        <Icon
          v-if="submitting"
          name="ic:baseline-autorenew"
          class="animate-spin"
        />
        {{ $t(item ? 'global.save' : 'item.submitAdd') }}
      </Action>
    </div>
  </div>
</template>
