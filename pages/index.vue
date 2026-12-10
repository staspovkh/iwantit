<script setup lang="ts">
const { t } = useI18n()

const steps = ['create', 'share', 'reserve']
const occasions = [
  'birthday',
  'newYear',
  'wedding',
  'housewarming',
  'baby',
  'graduation',
  'justBecause',
]
// Demo rows for the list preview in the hero
const demo = [
  {
    key: 'headphones',
    icon: 'ic:outline-headphones',
    color: 'bg-sun',
    price: '3 499 грн',
  },
  {
    key: 'book',
    icon: 'ic:outline-menu-book',
    color: 'bg-pink',
    price: '450 грн',
    taken: true,
  },
  {
    key: 'plant',
    icon: 'ic:outline-local-florist',
    color: 'bg-mint',
    price: '820 грн',
  },
]

useSeoMeta({
  title: t('landing.title'),
  ogTitle: 'iWantIt',
  ogDescription: t('landing.description'),
})

definePageMeta({
  middleware: defineNuxtRouteMiddleware(() => {
    const { user } = useUser()
    if (user.value) {
      const pending = usePendingSave().get()
      if (pending?.path.match(/^\/(?!\/)/)) {
        return navigateTo(pending.path)
      }
      return navigateTo(useLocalePath()({ name: 'account' }))
    }
  }),
})
</script>
<template>
  <div>
    <!-- Hero -->
    <section
      :class="[
        'grid grid-cols-[minmax(0,1fr)] gap-10 pt-4 md:pt-10',
        'lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center',
      ]"
    >
      <div>
        <span class="badge bg-mint text-sm shadow-pop-sm -rotate-2">
          {{ $t('landing.badge') }}
        </span>
        <h1
          :class="[
            'mt-5 font-display font-extrabold text-[32px]/10',
            'sm:text-[44px]/[3.4rem] lg:text-[56px]/[4.2rem] tracking-tight',
          ]"
        >
          {{ $t('landing.hero.before') }}
          <mark
            class="inline-block px-2 bg-sun text-ink border-2 border-ink rounded-[14px] -rotate-2 shadow-pop-sm"
          >
            {{ $t('landing.hero.mark') }}
          </mark>
          {{ $t('landing.hero.after') }}
        </h1>
        <p class="max-w-xl mt-5 text-lg/7 text-ink-soft font-medium">
          {{ $t('landing.description') }}
        </p>
        <div class="flex flex-wrap gap-3 mt-8">
          <ClientOnly>
            <LoginButton class="max-sm:w-full" />
          </ClientOnly>
          <Action button secondary to="#how" class="max-sm:w-full">
            {{ $t('landing.how') }}
          </Action>
        </div>
      </div>
      <div
        class="relative max-w-[460px] w-full mx-auto lg:mr-0 pb-10"
        aria-hidden="true"
      >
        <div class="card p-5 rotate-2">
          <div class="flex items-center gap-3">
            <span
              :class="[
                'flex items-center justify-center w-11 h-11 bg-pink',
                'border-2 border-ink rounded-full font-display font-bold',
              ]"
            >
              {{ $t('landing.demo.initial') }}
            </span>
            <span>
              <span class="block font-display font-bold">{{
                $t('landing.demo.title')
              }}</span>
              <span class="block text-sm text-ink-muted font-semibold">{{
                $t('landing.demo.meta')
              }}</span>
            </span>
          </div>
          <ul class="grid grid-cols-[minmax(0,1fr)] gap-3 mt-5">
            <li
              v-for="row in demo"
              :key="row.key"
              class="flex items-center gap-3 p-2 pr-3 border-2 border-ink rounded-[16px]"
            >
              <span
                :class="[
                  'relative flex items-center justify-center w-14 h-14 shrink-0 border-2 border-ink rounded-[12px]',
                  row.color,
                ]"
              >
                <Icon :name="row.icon" size="28" />
                <span
                  v-if="row.taken"
                  class="absolute inset-0 rounded-[10px] bg-ink/55"
                />
              </span>
              <span class="flex-1 min-w-0">
                <span class="block font-bold truncate">{{
                  $t(`landing.demo.items.${row.key}`)
                }}</span>
                <span
                  class="block font-display font-bold text-sm whitespace-nowrap"
                  >{{ row.price }}</span
                >
              </span>
              <span
                :class="[
                  'max-[420px]:hidden shrink-0 px-3 py-1.5 border-2 border-ink rounded-[10px] text-xs font-extrabold',
                  row.taken ? 'bg-bg-deep' : 'bg-primary text-white',
                ]"
              >
                {{ $t(row.taken ? 'landing.demo.taken' : 'global.reserve') }}
              </span>
            </li>
          </ul>
        </div>
        <div
          :class="[
            'absolute -left-2 sm:-left-8 bottom-0 flex items-center gap-3 pl-3 pr-5',
            'py-3 bg-ink text-white border-2 border-ink rounded-[18px] -rotate-3',
            'shadow-[5px_5px_0_var(--color-primary)]',
          ]"
        >
          <span
            class="flex items-center justify-center w-8 h-8 bg-mint text-ink rounded-[10px]"
          >
            <Icon name="ic:round-check" size="20" />
          </span>
          <span class="font-semibold">{{ $t('landing.demo.toast') }}</span>
        </div>
      </div>
    </section>

    <!-- How it works -->
    <section
      id="how"
      class="mt-16 md:mt-24 p-6 sm:p-10 md:p-14 bg-ink text-white rounded-[28px] md:rounded-[36px] scroll-mt-6"
    >
      <h2 class="font-display font-bold text-[28px]/9 md:text-[40px]/12">
        {{ $t('landing.how') }}
      </h2>
      <ol class="grid gap-5 mt-8 md:mt-10 md:grid-cols-3">
        <li
          v-for="(step, index) in steps"
          :key="step"
          class="p-6 bg-white text-ink border-2 border-ink rounded-[24px]"
          :class="index % 2 ? 'md:rotate-1' : 'md:-rotate-1'"
        >
          <span
            :class="[
              'inline-flex items-center justify-center w-14 h-14 bg-sun border-2',
              'border-ink rounded-[16px] shadow-pop-sm font-display font-extrabold text-xl',
            ]"
          >
            0{{ index + 1 }}
          </span>
          <p class="mt-5 font-display font-bold text-xl">
            {{ $t(`landing.steps.${step}.title`) }}
          </p>
          <p class="mt-2 text-ink-soft">
            {{ $t(`landing.steps.${step}.text`) }}
          </p>
        </li>
      </ol>
    </section>

    <!-- Occasions -->
    <section class="mt-16 md:mt-24 text-center">
      <h2 class="font-display font-bold text-[28px]/9 md:text-[40px]/12">
        {{ $t('landing.occasionsTitle') }}
      </h2>
      <ul class="flex flex-wrap justify-center gap-3 max-w-3xl mx-auto mt-8">
        <li
          v-for="(occasion, index) in occasions"
          :key="occasion"
          :class="[
            'px-5 py-3 border-2 border-ink rounded-[14px] shadow-pop-sm font-bold text-lg',
            itemColor(index),
            index % 2 ? 'rotate-2' : '-rotate-2',
          ]"
        >
          {{ $t(`landing.occasions.${occasion}`) }}
        </li>
      </ul>
    </section>

    <!-- Final call -->
    <section
      :class="[
        'relative overflow-hidden mt-16 md:mt-24 p-8 md:p-14 bg-primary',
        'text-white border-2 border-ink rounded-[28px] md:rounded-[36px] shadow-pop-lg text-center',
      ]"
    >
      <Confetti class="opacity-80" />
      <div class="relative">
        <h2
          class="font-display font-bold text-[28px]/9 md:text-[44px]/[3.25rem]"
        >
          {{ $t('landing.finalTitle') }}
        </h2>
        <p class="max-w-lg mx-auto mt-3 text-lg/7 text-white/90 font-medium">
          {{ $t('landing.finalText') }}
        </p>
        <ClientOnly>
          <LoginButton variant="sun" class="mx-auto mt-8 max-sm:w-full" />
        </ClientOnly>
      </div>
    </section>
  </div>
</template>
