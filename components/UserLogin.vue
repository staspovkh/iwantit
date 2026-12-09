<script setup lang="ts">
import type { GoogleSignInButton } from 'vue3-google-signin'
const { user, login, logout } = useUser()
const { t } = useI18n()
const route = useRoute()

const initial = computed(() =>
  (user.value?.name || user.value?.email || '?').trim().charAt(0).toUpperCase(),
)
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
      :trigger-class="
        [
          'flex items-center justify-center w-[42px] h-[42px] cursor-pointer',
          'bg-pink border-2 border-ink rounded-full font-display font-bold text-lg',
          'shadow-pop-sm transition-[transform,box-shadow] duration-100',
          'active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
        ].join(' ')
      "
    >
      <template #trigger>{{ initial }}</template>
    </ActionMenu>
    <template v-else>
      <GoogleSignInButton
        class="absolute opacity-0 pointer-events-none"
        one-tap
        auto-select
        text="signin"
        size="small"
        @success="login($event.credential)"
      />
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
