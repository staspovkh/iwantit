<script setup lang="ts">
// How to add wishes from a phone: «Поділитися → iWantIt» on Android (the
// installed web app's share target); on iPhone copy the link and paste it
// with the «Вставити» button of the form. (An iOS shortcut was tried and
// dropped: Safari hands it the page's content, not its address.)
const { t } = useI18n()
const localePath = useLocalePath()
const { canInstall, installed, install } = usePwaInstall()

const androidSteps = ['install', 'share', 'save'] as const
const iosSteps = ['copy', 'paste', 'save'] as const

useSeoMeta({
  title: t('phone.title'),
  description: t('phone.description'),
  ogTitle: t('phone.title'),
  ogDescription: t('phone.description'),
})
</script>
<template>
  <div class="max-w-[1060px] mx-auto">
    <h1 class="font-display font-bold text-[28px]/9 md:text-[40px]/12">
      {{ $t('phone.title') }}
    </h1>
    <p class="mt-3 max-w-[680px] text-lg text-ink-soft font-medium">
      {{ $t('phone.lead') }}
    </p>

    <div class="grid md:grid-cols-2 gap-6 md:gap-8 mt-8 md:mt-10">
      <section class="card shadow-pop p-6 md:p-8" aria-labelledby="android">
        <h2
          id="android"
          class="flex items-center gap-3 font-display font-bold text-xl"
        >
          <span
            class="grid place-items-center w-11 h-11 rounded-[14px] border-2 border-ink bg-mint"
          >
            <Icon name="ic:outline-android" size="24" />
          </span>
          Android
        </h2>
        <ol class="mt-6 space-y-5">
          <li v-for="(step, i) in androidSteps" :key="step" class="flex gap-4">
            <span
              class="shrink-0 grid place-items-center w-8 h-8 rounded-full bg-ink text-paper font-bold"
            >
              {{ i + 1 }}
            </span>
            <div class="pt-1">
              <p class="font-bold">{{ $t(`phone.android.${step}.title`) }}</p>
              <p class="mt-1 text-ink-soft font-medium">
                {{ $t(`phone.android.${step}.text`) }}
              </p>
              <ClientOnly v-if="step === 'install'">
                <p v-if="installed" class="mt-3 font-bold text-success-text">
                  {{ $t('phone.android.installed') }}
                </p>
                <Action
                  v-else-if="canInstall"
                  button
                  small
                  class="mt-3"
                  @click="install()"
                >
                  <Icon name="ic:outline-install-mobile" size="20" />
                  {{ $t('phone.android.installButton') }}
                </Action>
              </ClientOnly>
            </div>
          </li>
        </ol>
      </section>

      <section class="card shadow-pop p-6 md:p-8" aria-labelledby="ios">
        <h2
          id="ios"
          class="flex items-center gap-3 font-display font-bold text-xl"
        >
          <span
            class="grid place-items-center w-11 h-11 rounded-[14px] border-2 border-ink bg-pink"
          >
            <Icon name="ic:outline-phone-iphone" size="24" />
          </span>
          iPhone
        </h2>
        <ol class="mt-6 space-y-5">
          <li v-for="(step, i) in iosSteps" :key="step" class="flex gap-4">
            <span
              class="shrink-0 grid place-items-center w-8 h-8 rounded-full bg-ink text-paper font-bold"
            >
              {{ i + 1 }}
            </span>
            <div class="pt-1">
              <p class="font-bold">{{ $t(`phone.ios.${step}.title`) }}</p>
              <p class="mt-1 text-ink-soft font-medium">
                {{ $t(`phone.ios.${step}.text`) }}
              </p>
              <Action
                v-if="step === 'paste'"
                :to="localePath('/my/add')"
                button
                small
                class="mt-3"
              >
                <Icon name="ic:outline-content-paste" size="20" />
                {{ $t('phone.ios.openButton') }}
              </Action>
            </div>
          </li>
        </ol>
        <p
          class="mt-7 pt-5 border-t-2 border-dashed border-ink/25 text-ink-soft font-medium"
        >
          {{ $t('phone.ios.homeScreen') }}
        </p>
      </section>
    </div>

    <p class="mt-8 max-w-[680px] text-sm text-ink-muted font-medium">
      {{ $t('phone.note') }}
    </p>
  </div>
</template>
