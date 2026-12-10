<script setup lang="ts">
import { LIKE_KEYS, type PublicProfileCard, SIZE_KEYS } from '~/types/profile'

// A questionnaire as friends see it: only filled-in, visible sections
const props = defineProps<{ card: PublicProfileCard }>()
const { t, locale } = useI18n()

const birthday = computed(() => {
  const value = props.card.birthday
  if (!value?.month) {
    return ''
  }
  const date = new Date(2000, value.month - 1, value.day || 1)
  return new Intl.DateTimeFormat(locale.value, {
    month: 'long',
    ...(value.day ? { day: 'numeric' } : {}),
  }).format(date)
})

// People often type the unit themselves: «27.5 см»
const footCm = (value: unknown) =>
  t('profile.sizes.cm', { value: String(value).replace(/\s*см\.?$/i, '') })

const sizes = computed(() => [
  ...SIZE_KEYS.filter((key) => props.card.sizes?.[key]).map((key) => ({
    label: t(`profile.sizes.${key}`),
    value:
      key === 'foot_cm'
        ? footCm(props.card.sizes?.[key])
        : String(props.card.sizes?.[key]),
  })),
  ...(props.card.sizes?.custom ?? []),
])

const likes = computed(() =>
  LIKE_KEYS.filter((key) => props.card.likes?.[key]?.length).map((key) => ({
    key,
    label: t(`profile.likes.${key}`),
    values: props.card.likes?.[key] ?? [],
  })),
)
const hasLikes = computed(
  () => likes.value.length > 0 || Boolean(props.card.likes_note),
)
const hasDislikes = computed(
  () =>
    Boolean(props.card.dislikes?.length) || Boolean(props.card.dislikes_note),
)
</script>
<template>
  <div class="grid gap-4">
    <p v-if="card.about" class="text-lg/7 font-medium whitespace-pre-line">
      {{ card.about }}
    </p>
    <section
      v-if="birthday"
      class="flex items-center gap-3 p-4 bg-sun border-2 border-ink rounded-[18px]"
    >
      <Icon name="ic:outline-cake" size="26" />
      <div>
        <p class="text-sm font-bold text-ink-soft">
          {{ $t('profile.birthday.label') }}
        </p>
        <p class="font-display font-bold text-lg">{{ birthday }}</p>
      </div>
    </section>
    <section
      v-if="sizes.length"
      class="p-4 bg-lavender border-2 border-ink rounded-[18px]"
    >
      <h3 class="mb-3 font-display font-bold text-lg">
        {{ $t('profile.sizes.title') }}
      </h3>
      <dl class="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2">
        <div
          v-for="size in sizes"
          :key="size.label"
          class="px-3 py-2 bg-paper border-2 border-ink rounded-[12px] min-w-0"
        >
          <dt class="text-xs font-bold text-ink-soft truncate">
            {{ size.label }}
          </dt>
          <dd class="font-display font-bold break-words">{{ size.value }}</dd>
        </div>
      </dl>
    </section>
    <section
      v-if="hasLikes"
      class="p-4 bg-mint border-2 border-ink rounded-[18px]"
    >
      <h3 class="mb-3 font-display font-bold text-lg">
        {{ $t('profile.likes.title') }}
      </h3>
      <div v-for="group in likes" :key="group.key" class="mb-3 last:mb-0">
        <p class="mb-1.5 text-sm font-bold text-ink-soft">{{ group.label }}</p>
        <ul class="flex flex-wrap gap-1.5">
          <li
            v-for="value in group.values"
            :key="value"
            class="badge bg-paper text-sm"
          >
            {{ value }}
          </li>
        </ul>
      </div>
      <p
        v-if="card.likes_note"
        class="mt-3 font-medium whitespace-pre-line break-words"
      >
        {{ card.likes_note }}
      </p>
    </section>
    <section
      v-if="hasDislikes"
      class="p-4 bg-pink border-2 border-ink rounded-[18px]"
    >
      <h3 class="mb-3 flex items-center gap-2 font-display font-bold text-lg">
        <Icon name="ic:round-block" size="22" />
        {{ $t('profile.dislikes.title') }}
      </h3>
      <ul v-if="card.dislikes?.length" class="flex flex-wrap gap-1.5">
        <li
          v-for="value in card.dislikes"
          :key="value"
          class="badge bg-paper text-sm"
        >
          {{ value }}
        </li>
      </ul>
      <p
        v-if="card.dislikes_note"
        class="mt-3 font-medium whitespace-pre-line break-words"
      >
        {{ card.dislikes_note }}
      </p>
    </section>
  </div>
</template>
