<script setup lang="ts">
import type { ActionMenuItem } from '~/types'
import type { WishlistItem, WishlistTag } from '~/types/entities'

const { t } = useI18n()
const toast = useToast()
const { confirm } = useConfirm()
const { user } = useUser()
const { loading, tags, getTags, addTag, removeTag, sortTags } = useTags()

const { wishlists, getWishlists } = useWishlists()

const loaded = ref(false)

// How many wishes across all lists carry each tag (items store tag names)
const tagCount = (tag: WishlistTag) =>
  wishlists.value
    .flatMap((wishlist) => (wishlist as { item?: WishlistItem[] }).item ?? [])
    .filter((item) => item.tag?.includes(tag.id)).length

// Quick add from the inline field
const newTag = ref('')
const addInline = async () => {
  const name = newTag.value.trim()
  if (!name) {
    return
  }
  if (await addTag({ name })) {
    newTag.value = ''
    toast.success(t('toast.saved'))
  }
}
const modalOpen = ref(false)
const tagToEdit = ref<WishlistTag | undefined>()

const openModal = (tag?: WishlistTag) => {
  modalOpen.value = true
  tagToEdit.value = tag
}

const closeModal = () => {
  modalOpen.value = false
  tagToEdit.value = undefined
}

const submitModal = async (item: Partial<WishlistTag>) => {
  const ok = await addTag({
    ...item,
    id: tagToEdit.value?.id,
  })
  if (ok) {
    toast.success(t('toast.saved'))
    closeModal()
  }
}

const confirmRemove = async (tag: WishlistTag) => {
  if (
    await confirm({
      title: t('confirm.removeTitle', { name: tag.name ?? '' }),
      message: t('confirm.removeTagText'),
      confirmLabel: t('global.remove'),
      danger: true,
    })
  ) {
    if (await removeTag(tag.id)) {
      toast.success(t('toast.removed'))
    }
  }
}

const menuItems = (tag: WishlistTag): ActionMenuItem[] => [
  {
    label: t('tags.edit'),
    icon: 'ic:outline-edit',
    handler: () => openModal(tag),
  },
  {
    label: t('tags.remove'),
    icon: 'ic:outline-delete-forever',
    danger: true,
    handler: () => confirmRemove(tag),
  },
]

const load = async () => {
  await Promise.all([getTags(), getWishlists()])
  loaded.value = true
}
watch(user, () => load())
onMounted(() => {
  load()
})

const sortingMode = ref(false)
const sortingEl = ref<HTMLElement | null>(null)
const sortingItems = ref<WishlistTag[]>([])

const startSorting = () => {
  sortingItems.value = [...(tags.value ?? [])]
  sortingMode.value = true
  if (sortingItems.value.length) {
    nextTick(() => {
      useSortable(sortingEl, sortingItems, {
        ghostClass: 'opacity-50',
        chosenClass: '',
        animation: 300,
        delay: 200,
        delayOnTouchOnly: true,
      })
    })
  }
}
const finishSorting = async (save: boolean) => {
  if (save) {
    await sortTags(sortingItems.value)
  }
  nextTick(() => {
    sortingMode.value = false
    sortingItems.value = []
  })
}

useSeoMeta({ title: t('account.tags.title') })
</script>
<template>
  <div>
    <WishlistLayout v-if="user" :loading="loading && loaded">
      <template #hero>
        <div class="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div class="max-w-xl">
            <h1
              class="font-display font-bold text-[32px]/10 md:text-[44px]/[3.25rem]"
            >
              {{ $t('account.tags.title') }}
            </h1>
            <p class="mt-2 text-ink-soft font-medium">
              {{ $t('tags.description') }}
            </p>
          </div>
          <ToolbarAction
            v-if="!sortingMode && (tags.length > 1 || !loaded)"
            :disabled="!loaded"
            icon="ic:baseline-swap-vert"
            :label="$t('global.sort')"
            @click="startSorting()"
          />
        </div>
      </template>
      <SortingBar
        v-if="sortingMode"
        @done="finishSorting(true)"
        @cancel="finishSorting(false)"
      />
      <div class="max-w-[720px]">
        <form
          v-if="!sortingMode"
          class="flex gap-3 mb-6"
          @submit.prevent="addInline()"
        >
          <label class="sr-only" for="new-tag">{{ $t('tags.add') }}</label>
          <input
            id="new-tag"
            v-model="newTag"
            class="field-input !mt-0 flex-1"
            :placeholder="$t('tags.placeholder')"
            maxlength="40"
          />
          <Action
            button
            type="submit"
            icon="ic:round-plus"
            :disabled="!newTag.trim()"
          >
            <span class="hidden sm:inline">{{ $t('tags.addShort') }}</span>
            <span class="sr-only sm:hidden">{{ $t('tags.addShort') }}</span>
          </Action>
        </form>
        <ul
          v-if="!loaded && !tags.length"
          class="grid grid-cols-[minmax(0,1fr)] gap-3"
        >
          <RowSkeleton :count="4" />
        </ul>
        <EmptyState
          v-if="loaded && !tags.length"
          icon="ic:outline-sell"
          :title="$t('empty.tags.title')"
          :text="$t('empty.tags.text')"
        />
        <ul
          v-if="tags.length"
          ref="sortingEl"
          class="grid grid-cols-[minmax(0,1fr)] gap-3"
        >
          <li
            v-for="(tag, index) in sortingMode ? sortingItems : tags"
            :key="tag.id"
            :class="[
              'flex items-center gap-4 p-3 pr-3 bg-paper border-2 border-ink rounded-[18px] shadow-pop-sm',
              { 'cursor-grab select-none': sortingMode },
            ]"
          >
            <span
              :class="[
                'w-10 h-10 shrink-0 border-2 border-ink rounded-[12px]',
                itemColor(index),
              ]"
              aria-hidden="true"
            />
            <span class="flex-1 min-w-0">
              <span class="block font-bold text-lg/6 truncate">{{
                tag.name
              }}</span>
              <span class="block text-sm font-semibold text-ink-muted">
                {{
                  $t(`wishlist.count.${pluralIndex(tagCount(tag))}`, {
                    count: tagCount(tag),
                  })
                }}
              </span>
            </span>
            <Icon
              v-if="sortingMode"
              name="ic:baseline-drag-indicator"
              size="24"
              class="text-ink-muted"
            />
            <ActionMenu v-else :items="menuItems(tag)" small />
          </li>
        </ul>
      </div>
      <Modal
        :title="tagToEdit ? 'tags.edit' : 'tags.add'"
        :open="modalOpen"
        @close="closeModal()"
      >
        <WishlistTagForm :tag="tagToEdit" @submitted="submitModal($event)" />
      </Modal>
    </WishlistLayout>
  </div>
</template>
