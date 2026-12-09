<script setup lang="ts">
const { t } = useI18n()

const steps = [
  { icon: 'ic:outline-playlist-add', key: 'create' },
  { icon: 'ic:outline-share', key: 'share' },
  { icon: 'ic:outline-card-giftcard', key: 'reserve' },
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
      return navigateTo(useLocalePath()({ name: 'account' }))
    }
  }),
})
</script>
<template>
  <div class="max-w-4xl mx-auto text-center">
    <h1 class="text-3xl md:text-5xl font-serif font-bold tracking-wide">
      {{ $t('landing.title') }}
    </h1>
    <p class="max-w-xl mx-auto mt-4 text-lg text-black/70">
      {{ $t('landing.description') }}
    </p>
    <ClientOnly>
      <LoginButton class="mx-auto mt-8 w-fit" />
    </ClientOnly>
    <ol class="grid gap-4 mt-14 md:grid-cols-3 text-left">
      <li v-for="(step, index) in steps" :key="step.key" class="tile">
        <div class="flex items-center gap-3">
          <span
            :class="[
              'flex items-center justify-center w-10',
              'h-10 rounded-full bg-orange-100 text-orange-600',
            ]"
          >
            <Icon :name="step.icon" size="22" />
          </span>
          <span class="text-sm font-bold text-black/40">{{ index + 1 }}</span>
        </div>
        <p class="mt-3 font-bold">
          {{ $t(`landing.steps.${step.key}.title`) }}
        </p>
        <p class="mt-1 text-sm text-black/60">
          {{ $t(`landing.steps.${step.key}.text`) }}
        </p>
      </li>
    </ol>
  </div>
</template>
