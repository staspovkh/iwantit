<script setup lang="ts">
import { useForm } from 'vee-validate'
import type { Input } from '~/types'
import {
  LIKE_KEYS,
  type ProfileCard,
  type ProfileCardInput,
  SIZE_KEYS,
} from '~/types/profile'

// Edit one questionnaire: the own one («Моя») or one «for whom»
const props = defineProps<{
  card?: ProfileCard
  // A new «for whom» card when there is no card yet and isSelf is not set
  isSelf?: boolean
  ownName?: string | null
  submitting?: boolean
}>()
const emit = defineEmits<{ submitted: [ProfileCardInput] }>()
const { locale } = useI18n()

const own = computed(() => props.card?.is_self ?? props.isSelf ?? false)

type Values = Record<string, string | string[] | boolean>

const EMPTY_CARD: Partial<ProfileCard> = {
  public: false,
  show_sizes: true,
  show_likes: true,
  show_dislikes: true,
  show_birthday: false,
}

const initialValues = (): Values => {
  const card = { ...EMPTY_CARD, ...props.card }
  const name = own.value ? props.ownName : card.name
  return {
    name: name || '',
    about: card.about || '',
    birthday_day: String(card.birthday_day || ''),
    birthday_month: String(card.birthday_month || ''),
    ...Object.fromEntries(
      SIZE_KEYS.map((key) => [key, card.sizes?.[key] || '']),
    ),
    ...Object.fromEntries(
      LIKE_KEYS.map((key) => [`likes_${key}`, card.likes?.[key] || []]),
    ),
    likes_note: card.likes_note || '',
    dislikes: card.dislikes || [],
    dislikes_note: card.dislikes_note || '',
    public: Boolean(card.public),
    show_sizes: Boolean(card.show_sizes),
    show_likes: Boolean(card.show_likes),
    show_dislikes: Boolean(card.show_dislikes),
    show_birthday: Boolean(card.show_birthday),
  }
}

const { values, handleSubmit, meta } = useForm<Values>({
  initialValues: initialValues(),
})

// Own size rows («Постіль — 200×220»), kept outside vee-validate
const custom = ref((props.card?.sizes?.custom ?? []).map((row) => ({ ...row })))
const addCustom = () => custom.value.push({ label: '', value: '' })

const field = (name: string, extra: Partial<Input> = {}) =>
  ({
    name,
    type: 'text',
    value: values[name],
    ...extra,
  }) as Input

const tagsField = (name: string, label: string) =>
  field(name, {
    type: 'select',
    label,
    // The chips themselves: the multiselect shows only known options
    options: (Array.isArray(values[name]) ? values[name] : []).map((value) => ({
      value,
      label: value,
    })),
    mode: 'tags',
    searchable: true,
    createOption: true,
    placeholder: 'profile.chipsPlaceholder',
  } as Partial<Input>)

const toggle = (name: string, label: string) =>
  field(name, { type: 'checkbox', label, fancy: true } as Partial<Input>)

const dayOptions = Array.from({ length: 31 }, (_, index) => ({
  value: String(index + 1),
  label: String(index + 1),
}))
const monthOptions = computed(() =>
  Array.from({ length: 12 }, (_, index) => ({
    value: String(index + 1),
    label: new Intl.DateTimeFormat(locale.value, { month: 'long' }).format(
      new Date(2000, index, 1),
    ),
  })),
)

const text = (value: unknown) => String(value ?? '').trim() || null
const number = (value: unknown) => Number(value) || null
const list = (value: unknown) =>
  (Array.isArray(value) ? value : []).map(String).filter(Boolean)

const submit = handleSubmit((form) => {
  emit('submitted', {
    id: props.card?.id,
    is_self: own.value,
    name: text(form.name),
    about: text(form.about),
    birthday_day: number(form.birthday_day),
    birthday_month: number(form.birthday_month),
    sizes: {
      ...Object.fromEntries(SIZE_KEYS.map((key) => [key, text(form[key])])),
      custom: custom.value
        .map((row) => ({ label: row.label.trim(), value: row.value.trim() }))
        .filter((row) => row.label && row.value),
    },
    likes: Object.fromEntries(
      LIKE_KEYS.map((key) => [key, list(form[`likes_${key}`])]),
    ),
    likes_note: text(form.likes_note),
    dislikes: list(form.dislikes),
    dislikes_note: text(form.dislikes_note),
    public: Boolean(form.public),
    show_sizes: Boolean(form.show_sizes),
    show_likes: Boolean(form.show_likes),
    show_dislikes: Boolean(form.show_dislikes),
    show_birthday: Boolean(form.show_birthday),
  })
})

const sectionClass =
  'mb-5 p-4 md:p-5 border-2 border-ink rounded-[20px] bg-white'
const headingClass = 'mb-4 font-display font-bold text-xl'
</script>
<template>
  <form novalidate @submit.prevent="submit">
    <div
      :class="[
        sectionClass,
        values.public ? 'bg-mint!' : 'bg-bg!',
        'transition-colors',
      ]"
    >
      <FormField v-bind="toggle('public', 'profile.public.label')" />
      <p class="mt-2 text-sm text-ink-soft">
        {{ $t(values.public ? 'profile.public.on' : 'profile.public.off') }}
      </p>
    </div>

    <section :class="sectionClass">
      <h3 :class="headingClass">{{ $t('profile.sections.about') }}</h3>
      <FormField
        v-bind="
          field('name', {
            label: own ? 'profile.name.own' : 'profile.name.other',
            caption: own
              ? 'profile.name.ownCaption'
              : 'profile.name.otherCaption',
            required: !own,
            maxlength: 40,
          })
        "
        class="mb-4"
      />
      <FormField
        v-bind="
          field('about', {
            type: 'textarea',
            label: 'profile.about',
            maxlength: 300,
          })
        "
        class="mb-4"
      />
      <p class="field-label mb-1.5">{{ $t('profile.birthday.label') }}</p>
      <div class="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 mb-4">
        <FormField
          v-bind="
            field('birthday_day', {
              type: 'select',
              options: dayOptions,
              placeholder: 'profile.birthday.day',
            } as Partial<Input>)
          "
        />
        <FormField
          v-bind="
            field('birthday_month', {
              type: 'select',
              options: monthOptions,
              placeholder: 'profile.birthday.month',
            } as Partial<Input>)
          "
        />
      </div>
      <FormField v-bind="toggle('show_birthday', 'profile.birthday.show')" />
    </section>

    <section :class="sectionClass">
      <h3 :class="headingClass">{{ $t('profile.sizes.title') }}</h3>
      <div class="grid grid-cols-2 gap-x-3">
        <FormField
          v-for="key in SIZE_KEYS"
          :key="key"
          v-bind="
            field(key, {
              label: `profile.sizes.${key}`,
              placeholder: `profile.sizes.hint.${key}`,
              maxlength: 20,
            } as Partial<Input>)
          "
          class="mb-4 min-w-0"
        />
      </div>
      <p class="field-label mb-1.5">{{ $t('profile.sizes.custom') }}</p>
      <div
        v-for="(row, index) in custom"
        :key="index"
        class="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2 mb-2"
      >
        <input
          v-model="row.label"
          maxlength="30"
          :placeholder="$t('profile.sizes.customLabel')"
          :aria-label="$t('profile.sizes.customLabel')"
          class="min-w-0 px-3 py-2.5 bg-white border-2 border-ink rounded-[14px] outline-none focus:shadow-pop-sm"
        />
        <input
          v-model="row.value"
          maxlength="30"
          :placeholder="$t('profile.sizes.customValue')"
          :aria-label="$t('profile.sizes.customValue')"
          class="min-w-0 px-3 py-2.5 bg-white border-2 border-ink rounded-[14px] outline-none focus:shadow-pop-sm"
        />
        <button
          type="button"
          class="flex items-center justify-center w-11 border-2 border-ink rounded-[14px] cursor-pointer hover:bg-bg"
          :aria-label="$t('global.remove')"
          @click="custom.splice(index, 1)"
        >
          <Icon name="ic:round-close" size="20" />
        </button>
      </div>
      <Action
        v-if="custom.length < 10"
        button
        secondary
        small
        icon="ic:round-plus"
        class="mb-4"
        @click="addCustom()"
      >
        {{ $t('profile.sizes.addCustom') }}
      </Action>
      <FormField v-bind="toggle('show_sizes', 'profile.showSection')" />
    </section>

    <section :class="sectionClass">
      <h3 :class="headingClass">{{ $t('profile.likes.title') }}</h3>
      <FormField
        v-for="key in LIKE_KEYS"
        :key="key"
        v-bind="tagsField(`likes_${key}`, `profile.likes.${key}`)"
        class="mb-4"
      />
      <FormField
        v-bind="
          field('likes_note', {
            type: 'textarea',
            label: 'profile.likes.note',
            maxlength: 500,
          })
        "
        class="mb-4"
      />
      <FormField v-bind="toggle('show_likes', 'profile.showSection')" />
    </section>

    <section :class="[sectionClass, 'bg-pink/25!']">
      <h3 :class="headingClass">{{ $t('profile.dislikes.title') }}</h3>
      <FormField
        v-bind="tagsField('dislikes', 'profile.dislikes.chips')"
        class="mb-4"
      />
      <FormField
        v-bind="
          field('dislikes_note', {
            type: 'textarea',
            label: 'profile.dislikes.note',
            maxlength: 500,
          })
        "
        class="mb-4"
      />
      <FormField v-bind="toggle('show_dislikes', 'profile.showSection')" />
    </section>

    <div
      :class="[
        'sticky bottom-0 z-10 -mx-5 md:-mx-8 -mb-5 md:-mb-4',
        'px-5 md:px-8 py-3.5 md:py-3 bg-white border-t-2 border-ink/10',
      ]"
    >
      <Action
        button
        type="submit"
        class="w-full"
        :disabled="submitting || (!own && !values.name) || !meta.valid"
      >
        <Icon
          v-if="submitting"
          name="ic:baseline-autorenew"
          class="animate-spin"
        />
        {{ $t('global.save') }}
      </Action>
    </div>
  </form>
</template>
