<script setup lang="ts">
const { user } = useUser()
const { t } = useI18n()
const route = useRoute()

useHead({
  htmlAttrs: { lang: 'uk' },
  titleTemplate: (title) => (title ? `${title} · iWantIt` : 'iWantIt'),
  link: [
    { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
    {
      rel: 'icon',
      type: 'image/png',
      sizes: '32x32',
      href: '/favicon-32x32.png',
    },
    { rel: 'icon', href: '/favicon.ico', sizes: '48x48' },
    { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
    { rel: 'manifest', href: '/site.webmanifest' },
  ],
})
useSeoMeta({
  description: t('landing.description'),
  ogSiteName: 'iWantIt',
  ogType: 'website',
})

const nav = computed(() => [
  {
    to: '/my',
    label: 'nav.wishlists',
    icon: 'ic:outline-card-giftcard',
    exact: true,
  },
  { to: '/my/saved', label: 'nav.saved', icon: 'ic:round-bookmark-border' },
  { to: '/my/profiles', label: 'nav.profile', icon: 'ic:outline-badge' },
  { to: '/my/tags', label: 'nav.tags', icon: 'ic:outline-sell' },
])
const isActive = (item: { to: string; exact?: boolean }) =>
  route.path === item.to || (!item.exact && route.path.startsWith(item.to))
</script>
<template>
  <div class="flex flex-col min-h-screen">
    <NuxtLoadingIndicator color="#5B3DF5" />
    <header id="siteHeader" class="relative">
      <div
        class="max-w-[1180px] mx-auto px-4 md:px-8 h-[76px] md:h-[92px] flex items-center gap-4 md:gap-8"
      >
        <NuxtLink
          :to="user ? '/my' : '/'"
          :aria-label="'iWantIt'"
          class="shrink-0"
        >
          <Logo />
        </NuxtLink>
        <!-- Rendered on the server too (the session is in cookies), so the
             header has its final height from the first paint -->
        <nav
          v-if="user"
          class="hidden md:flex items-center gap-2"
          :aria-label="$t('nav.label')"
        >
          <NuxtLink
            v-for="item in nav"
            :key="item.to"
            :to="item.to"
            :aria-current="isActive(item) ? 'page' : undefined"
            :class="[
              'px-4 py-2 rounded-[12px] border-2 font-bold text-[15px]/5 transition-colors',
              isActive(item)
                ? 'bg-ink text-paper border-ink'
                : 'border-transparent hover:border-ink',
            ]"
          >
            {{ $t(item.label) }}
          </NuxtLink>
        </nav>
        <div class="flex items-center gap-2 ml-auto">
          <MobileNav v-if="user" :items="nav" class="md:hidden" />
          <UserLogin />
        </div>
      </div>
    </header>
    <main
      class="flex-1 w-full max-w-[1180px] mx-auto px-4 md:px-8 pt-4 pb-12 md:pt-6 md:pb-20"
    >
      <slot />
    </main>
    <footer class="border-t-2 border-ink/10">
      <div
        :class="[
          'max-w-[1180px] mx-auto px-4 md:px-8 py-5 flex items-center gap-3',
          'text-sm font-semibold text-ink-muted',
        ]"
      >
        <Logo :size="26" :text="false" />
        <span class="min-w-0 flex-1">{{
          $t('footer.text', { year: 2026 })
        }}</span>
        <ThemeSwitch class="shrink-0" />
      </div>
    </footer>
    <ClientOnly>
      <Toasts />
      <ConfirmDialog />
    </ClientOnly>
  </div>
</template>
