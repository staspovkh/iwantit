<script setup lang="ts">
const { user, login, logout } = useUser()
const { t } = useI18n()
const route = useRoute()

const initial = computed(() =>
  (user.value?.name || user.value?.email || '?').trim().charAt(0).toUpperCase(),
)
// One Tap for guests, loaded after their first interaction
const oneTap = useGoogleOneTap((token) => login(token))
onMounted(() => {
  watch(
    () => Boolean(user.value),
    (signedIn) => (signedIn ? oneTap.disarm() : oneTap.arm()),
    { immediate: true },
  )
})

const menu = computed(() => [
  {
    label: t('account.logout'),
    icon: 'ic:outline-logout',
    handler: () => logout(),
  },
])
</script>
<template>
  <div class="flex items-center gap-3">
    <ActionMenu
      v-if="user"
      :items="menu"
      :label="user.name || user.email"
      :trigger-class="'btn-icon bg-pink rounded-full font-display font-bold text-lg'"
    >
      <template #trigger>{{ initial }}</template>
    </ActionMenu>
    <template v-else>
      <Action button secondary small @click="login()">
        {{ $t('account.login') }}
      </Action>
      <Action
        v-if="route.path !== '/'"
        button
        small
        class="hidden sm:inline-flex"
        @click="login()"
      >
        {{ $t('nav.createList') }}
      </Action>
    </template>
  </div>
</template>
