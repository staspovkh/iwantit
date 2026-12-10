<script setup lang="ts">
const { user } = useUser()
const { t } = useI18n()

useSeoMeta({ title: t('account.login') })

definePageMeta({
  middleware: defineNuxtRouteMiddleware(async () => {
    const { user } = useUser()
    if (user.value) {
      const pending = usePendingSave().get()
      if (pending?.path.match(/^\/(?!\/)/)) {
        return navigateTo(pending.path)
      }
      const localePath = useLocalePath()
      return navigateTo(localePath({ name: 'account' }))
    }
  }),
})

watch(user, () => {
  if (user.value) {
    const localePath = useLocalePath()
    return navigateTo(localePath({ name: 'account' }))
  }
})
</script>
<template>
  <div
    class="max-w-[460px] mx-auto mt-2 md:mt-8 p-7 md:p-10 card shadow-pop-lg text-center"
  >
    <div class="flex justify-center">
      <Logo :size="88" :text="false" />
    </div>
    <h1 class="mt-7 font-display font-bold text-[28px]/9">
      {{ $t('login.title') }}
    </h1>
    <p class="mt-3 text-ink-soft font-medium">{{ $t('login.text') }}</p>
    <ClientOnly>
      <LoginButton class="w-full mt-7" />
    </ClientOnly>
    <div class="my-7 border-t-2 border-dashed border-ink/25" />
    <p class="text-sm text-ink-muted">{{ $t('login.guestNote') }}</p>
  </div>
</template>
