<script setup lang="ts">
import type { ProfileCard, ProfileCardInput } from '~/types/profile'

const { t } = useI18n()
const { confirm } = useConfirm()
const {
  name,
  ownCard,
  otherCards,
  loaded,
  loading,
  getProfile,
  saveCard,
  removeCard,
} = useProfile()

// What the edit modal is for: an existing card, a new own one or a new
// «for whom» one
const editing = ref<{ card?: ProfileCard; isSelf?: boolean } | null>(null)
const previewing = ref<ProfileCard | null>(null)

const editTitle = computed(() => {
  if (!editing.value) {
    return ''
  }
  const own = editing.value.card?.is_self ?? editing.value.isSelf
  if (own) {
    return 'profile.ownTitle'
  }
  return editing.value.card ? 'profile.editTitle' : 'profile.addTitle'
})

const submit = async (card: ProfileCardInput) => {
  if (await saveCard(card)) {
    editing.value = null
  }
}

const confirmRemove = async (card: ProfileCard) => {
  if (
    await confirm({
      title: t('profile.removeTitle', { name: card.name ?? '' }),
      message: t('profile.removeText'),
      confirmLabel: t('global.remove'),
      danger: true,
    })
  ) {
    removeCard(card.id)
  }
}

onMounted(() => getProfile(true))

useHead({ title: t('profile.title') })
</script>
<template>
  <WishlistLayout>
    <template #hero>
      <div class="mb-8 md:mb-10">
        <h1
          class="font-display font-bold text-[32px]/10 md:text-[44px]/[3.25rem]"
        >
          {{ $t('profile.title') }}
        </h1>
        <p class="mt-2 max-w-2xl text-ink-soft font-medium">
          {{ $t('profile.lead') }}
        </p>
      </div>
    </template>
    <div
      v-if="!loaded"
      class="grid gap-5 sm:grid-cols-[repeat(auto-fill,minmax(320px,1fr))]"
    >
      <div
        v-for="index in 2"
        :key="index"
        class="h-[180px] rounded-[24px] bg-white/60 border-2 border-ink/15 animate-pulse"
      />
    </div>
    <div
      v-else
      :class="[
        'grid gap-5 sm:grid-cols-[repeat(auto-fill,minmax(320px,1fr))] sm:gap-7',
        { 'opacity-60 pointer-events-none': loading },
      ]"
    >
      <ProfileCardTile
        :card="ownCard"
        :title="name || $t('profile.mine')"
        own
        @edit="editing = { card: ownCard, isSelf: true }"
        @preview="previewing = ownCard ?? null"
      />
      <ProfileCardTile
        v-for="(card, index) in otherCards"
        :key="card.id"
        :card="card"
        :title="card.name || ''"
        :color-index="index + 1"
        @edit="editing = { card }"
        @preview="previewing = card"
        @remove="confirmRemove(card)"
      />
      <button
        type="button"
        :class="[
          'flex flex-col items-center justify-center gap-2 min-h-[180px] p-6 cursor-pointer',
          'border-2 border-dashed border-ink rounded-[24px] font-bold text-primary',
          'hover:bg-white/60 transition-colors',
        ]"
        @click="editing = { isSelf: false }"
      >
        <Icon name="ic:round-plus" size="32" />
        {{ $t('profile.add') }}
        <span class="text-sm font-medium text-ink-soft">
          {{ $t('profile.addHint') }}
        </span>
      </button>
    </div>
    <Modal :title="editTitle" :open="Boolean(editing)" @close="editing = null">
      <ProfileCardForm
        v-if="editing"
        :card="editing.card"
        :is-self="editing.isSelf"
        :own-name="name"
        :submitting="loading"
        @submitted="submit($event)"
      />
    </Modal>
    <Modal
      :title="$t('profile.previewTitle')"
      :open="Boolean(previewing)"
      @close="previewing = null"
    >
      <template v-if="previewing">
        <p
          v-if="!previewing.public"
          class="mb-4 p-3 bg-bg border-2 border-ink/20 rounded-[14px] text-sm font-bold"
        >
          {{ $t('profile.previewHidden') }}
        </p>
        <ProfileView :card="toPublicCard(previewing, name)" />
        <p
          v-if="!cardHasContent(toPublicCard(previewing, name))"
          class="text-ink-soft font-medium"
        >
          {{ $t('profile.previewEmpty') }}
        </p>
      </template>
    </Modal>
  </WishlistLayout>
</template>
