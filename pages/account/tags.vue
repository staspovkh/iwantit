<script setup lang="ts">
import type { WishlistTag } from '~/types/entities'

const { t } = useI18n()
const toast = useToast()
const { confirm } = useConfirm()
const { user } = useUser()
const { loading, tags, getTags, addTag, removeTag, sortTags } = useTags()

const loaded = ref(false)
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

const load = async () => {
  await getTags()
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
    <WishlistLayout
      v-if="user"
      :title="$t('account.tags.title')"
      :loading="loading && loaded"
    >
      <template v-if="!sortingMode && tags.length" #actions>
        <ToolbarAction
          v-if="tags.length > 1"
          icon="ic:baseline-swap-vert"
          :label="$t('global.sort')"
          @click="startSorting()"
        />
        <Action button small icon="ic:outline-plus" @click="openModal()">
          {{ $t('tags.add') }}
        </Action>
      </template>
      <SortingBar
        v-if="sortingMode"
        @done="finishSorting(true)"
        @cancel="finishSorting(false)"
      />
      <EmptyState
        v-if="loaded && !tags.length"
        icon="ic:outline-sell"
        :title="$t('empty.tags.title')"
        :text="$t('empty.tags.text')"
        :action-label="$t('empty.tags.action')"
        @action="openModal()"
      />
      <ul
        v-if="tags.length"
        ref="sortingEl"
        class="flex flex-wrap justify-center gap-4 mt-4"
      >
        <li
          v-for="tag in sortingMode ? sortingItems : tags"
          :key="tag.id"
          :class="[
            'tile flex items-center justify-between gap-1 font-bold',
            {
              'cursor-grab': sortingMode,
            },
          ]"
        >
          <span class="mr-auto pl-1 pr-2">{{ tag.name }}</span>
          <template v-if="!sortingMode">
            <Action
              class="p-2"
              icon="ic:outline-edit"
              :title="$t('tags.edit')"
              :aria-label="$t('tags.edit')"
              @click="openModal(tag)"
            />
            <Action
              class="p-2 text-error"
              icon="ic:outline-delete-forever"
              :title="$t('tags.remove')"
              :aria-label="$t('tags.remove')"
              @click="confirmRemove(tag)"
            />
          </template>
        </li>
      </ul>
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
