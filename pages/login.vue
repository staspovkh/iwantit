<script setup lang="ts">
const { user } = useUser()
const { t } = useI18n()

useSeoMeta({ title: t('account.login') })

definePageMeta({
  middleware: defineNuxtRouteMiddleware(async () => {
    const { user } = useUser()
    if (user.value) {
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
  <div class="max-w-sm mx-auto tile p-8 text-center">
    <h1 class="text-2xl font-serif font-bold">{{ $t('login.title') }}</h1>
    <p class="mt-3 text-sm text-black/60">{{ $t('login.text') }}</p>
    <ClientOnly>
      <LoginButton class="w-full mt-6" />
    </ClientOnly>
  </div>
</template>
