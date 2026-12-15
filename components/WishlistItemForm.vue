<script setup lang="ts">
import type { WishlistItem } from '~/types/entities'
import type { InputValue } from '~/types'
import { pictureSource } from '~/utils/pictures'
import { giftKind } from '~/utils/itemShares'

// Field order is the form order: the essentials first, the rest under
// "More details" (see `moreFields`)
const defaultModel = {
  link: '',
  name: '',
  price: '',
  currency: 'UAH',
  level: '0',
  picture: '',
  picture_remove_background: false,
  gift_kind: 'one',
  quantity: '',
  description: '',
  brand: '',
  tag: [],
}
const moreFields = ['gift_kind', 'quantity', 'brand', 'description', 'tag']

const item2Form = (item?: Partial<WishlistItem>) => {
  const result: Record<string, InputValue | undefined> =
    entityToForm<Omit<WishlistItem, 'id'>>(item)
  if (item?.picture) {
    // The form edits the source; our own copy is made from it on save
    result.picture = pictureSource(item.picture) || ''
  }
  // quantity 0 (no limit) shows as an empty field
  result.gift_kind = giftKind(item)
  result.quantity =
    item?.quantity && item.quantity > 1 ? String(item.quantity) : ''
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
  // Read the shop's page for item.link as soon as the form opens (/my/add):
  // the form shows at once and fills in, with its usual parsing state.
  // `parseHtml` is the page markup the bookmarklet sent
  parseOnMount?: boolean
  parseHtml?: string
  // Everything is shown but locked until the page has its data (/my/add)
  disabled?: boolean
}>()

const formRef = ref<{ ready: boolean }>()
const formId = 'form-wishlist-item'

const { model, updateModel } = useEntityForm<typeof defaultModel>(
  defaultModel,
  computed(() => item2Form(props.item)),
)
const { tags, getTags } = useTags()

const itemLoading = ref(false)

// While the shop's page is read the fields stay in place, just locked, so
// nothing jumps when the data arrives
const locked = computed(() => itemLoading.value || Boolean(props.disabled))

const fieldsExt = computed(() => {
  const ext: Record<string, Record<string, unknown>> = {
    price: { half: true },
    currency: { half: true },
    gift_kind: {
      caption:
        model.gift_kind === 'group' ? 'forms.giftKind.groupCaption' : undefined,
    },
    quantity: { skip: model.gift_kind !== 'many' },
    tag: {
      options: tags.value.map((tag) => ({
        label: tag.name ?? tag.id,
        value: tag.name ?? tag.id,
      })),
    },
  }
  if (locked.value) {
    for (const name of Object.keys(defaultModel)) {
      ext[name] = { ...ext[name], disabled: true }
    }
  }
  return ext
})

// Own photo upload. Files uploaded here but not saved with the item are
// deleted when the form closes; the server deletes the replaced one on save
const { uploading, upload, remove: removePictures } = usePictureUpload()
const fileInput = ref<HTMLInputElement>()
const uploadError = ref(false)
const sessionUploads = new Set<string>()
let formSubmitted = false

const pickPicture = () => fileInput.value?.click()

const onPictureChosen = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) {
    return
  }
  uploadError.value = false
  try {
    const url = await upload(file)
    const previous = model.picture
    sessionUploads.add(url)
    updateModel({ picture: url })
    if (previous && sessionUploads.has(previous)) {
      sessionUploads.delete(previous)
      removePictures([previous])
    }
  } catch {
    uploadError.value = true
  }
}

onBeforeUnmount(() => {
  const unused = [...sessionUploads].filter(
    (url) => !formSubmitted || url !== model.picture,
  )
  if (unused.length) {
    removePictures(unused)
  }
})

const parseError = ref(false)

const looksLikeUrl = (value: string) =>
  /^https?:\/\/\S+\.\S+/i.test(value.trim())

const updateModelFromUrl = async (url: string, html?: string) => {
  if (!looksLikeUrl(url)) {
    return
  }
  itemLoading.value = true
  parseError.value = false
  const item = await parseWishlistItem(url.trim(), html)
  if (item.name || item.picture?.length) {
    updateModel(item2Form(item))
  } else {
    parseError.value = true
  }
  itemLoading.value = false
}

// Paste from the clipboard in one tap (on a phone: «Копіювати» in the shop,
// then this button), shown while the link field is empty
const canPaste = ref(false)
onMounted(() => {
  canPaste.value = typeof navigator.clipboard?.readText === 'function'
})
const pasteLink = async () => {
  try {
    const text = await navigator.clipboard.readText()
    const url = text.match(/https?:\/\/[^\s<>"'«»]+/i)?.[0]
    if (url) {
      model.link = url
      updateModelFromUrl(url)
    } else {
      parseError.value = true
    }
  } catch {
    // Permission denied: the field still takes a normal paste
  }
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

// The kind of gift as the database keeps it (utils/itemShares.ts)
const giftFields = (data: { gift_kind?: string; quantity?: string }) => {
  const quantity = Number(data.quantity)
  return {
    quantity:
      data.gift_kind === 'many'
        ? Number.isInteger(quantity) && quantity >= 1
          ? quantity
          : 0
        : null,
    group_gift: data.gift_kind === 'group',
  }
}

const previewItem = computed<WishlistItem>(() => ({
  ...props.item,
  id: props.item?.id ?? 'preview',
  name: model.name,
  description: model.description,
  picture: model.picture ? [model.picture] : [],
  picture_remove_background: Boolean(model.picture_remove_background),
  price: model.price
    ? Number(String(model.price).replace(',', '.'))
    : undefined,
  currency: model.currency,
  brand: model.brand,
  link: model.link,
  level: model.level ? Number(model.level) : undefined,
  tag: model.tag,
  ...giftFields(model),
}))

const submitForm = (data: typeof defaultModel) => {
  formSubmitted = true
  const { gift_kind, quantity, ...rest } = data
  const formData = {
    ...rest,
    ...giftFields({ gift_kind, quantity }),
    picture: data.picture ? [data.picture] : undefined,
    picture_remove_background: Boolean(data.picture_remove_background),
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

// The page may hand over the link after the form is already on screen
if (import.meta.client) {
  watch(
    () => (props.parseOnMount ? props.item?.link : undefined),
    (link) => {
      if (link) {
        updateModelFromUrl(link, props.parseHtml)
      }
    },
    { immediate: true },
  )
}
</script>
<template>
  <div>
    <div
      class="md:grid md:grid-cols-[minmax(0,1fr)_340px] md:items-start md:gap-8"
    >
      <!-- Phones: the real tile at the size friends see it in the
           two-column grid, with the caption beside it -->
      <div
        class="md:hidden flex items-start gap-4 mb-5 p-3 bg-bg border-2 border-ink rounded-[18px]"
        aria-hidden="true"
      >
        <WishlistItemPreview
          class="w-[150px] shrink-0"
          :item="previewItem"
          :index="index"
          :loading="itemLoading"
        />
        <div class="min-w-0 pt-1">
          <p
            class="text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink-muted"
          >
            {{ $t('item.previewLabel') }}
          </p>
          <p class="mt-2 text-sm text-ink-muted">
            {{ $t('item.previewCaption') }}
          </p>
        </div>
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
          :model="model"
          :fields-ext="fieldsExt"
          :more="moreFields"
          :submitting="submitting"
          :disabled="locked"
          name="wishlist-item"
          @submitted="submitForm($event as typeof defaultModel)"
        >
          <template #link-action>
            <button
              v-if="canPaste && !model.link"
              type="button"
              class="btn-sun btn-sm shrink-0 h-8 !min-h-8 -my-1 -mr-2 !px-3 !py-0 whitespace-nowrap"
              :disabled="locked"
              @click="pasteLink()"
            >
              <Icon name="ic:outline-content-paste" size="18" />
              {{ $t('forms.link.paste') }}
            </button>
            <button
              v-else
              type="button"
              class="btn-sun btn-sm shrink-0 h-8 !min-h-8 -my-1 -mr-2 !px-3 !py-0 whitespace-nowrap"
              :disabled="!model.link || locked"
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
          <template #picture-action>
            <button
              type="button"
              class="btn-sun btn-sm shrink-0 h-8 !min-h-8 -my-1 -mr-2 !px-3 !py-0 whitespace-nowrap"
              :disabled="uploading || locked"
              @click="pickPicture()"
            >
              <Icon
                :name="
                  uploading
                    ? 'ic:baseline-autorenew'
                    : 'ic:outline-add-photo-alternate'
                "
                :class="{ 'animate-spin': uploading }"
                size="18"
              />
              {{ $t('forms.picture.upload') }}
            </button>
            <input
              ref="fileInput"
              type="file"
              accept="image/*"
              class="hidden"
              @change="onPictureChosen"
            />
          </template>
          <template #picture-after>
            <p
              v-if="uploading || uploadError"
              :role="uploadError ? 'alert' : 'status'"
              :class="[
                '-mt-2 mb-5 text-sm font-semibold',
                uploadError ? 'text-danger' : 'text-ink-muted',
              ]"
            >
              {{
                $t(
                  uploadError
                    ? 'forms.picture.uploadError'
                    : 'forms.picture.uploading',
                )
              }}
            </p>
          </template>
        </Form>
      </div>
      <aside
        :class="[
          'hidden md:block sticky top-[calc(var(--modal-sticky-top,0px)+1rem)]',
          'p-6 bg-bg border-2 border-ink rounded-[24px]',
        ]"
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
    <ModalFooter :inline="inline">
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
        :loading="submitting"
      >
        {{ $t(item ? 'global.save' : 'item.submitAdd') }}
      </Action>
    </ModalFooter>
  </div>
</template>
