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
  meta: [{ name: 'theme-color', content: '#F3EEFF' }],
})
useSeoMeta({
  description: t('landing.description'),
  ogSiteName: 'iWantIt',
  ogType: 'website',
})

const nav = computed(() => [
  { to: '/account', label: 'nav.wishlists', exact: true },
  { to: '/saved', label: 'nav.saved' },
  { to: '/account/profile', label: 'nav.profile' },
  { to: '/account/tags', label: 'nav.tags' },
])
const isActive = (item: { to: string; exact?: boolean }) =>
  route.path === item.to || (!item.exact && route.path.startsWith(item.to))
</script>
<template>
  <div class="flex flex-col min-h-screen">
    <NuxtLoadingIndicator color="#5B3DF5" />
    <header id="siteHeader">
      <div
        class="max-w-[1180px] mx-auto px-4 md:px-8 py-4 md:py-6 flex items-center gap-4 md:gap-8"
      >
        <NuxtLink
          :to="user ? '/account' : '/'"
          :aria-label="'iWantIt'"
          class="shrink-0"
        >
          <Logo />
        </NuxtLink>
        <ClientOnly>
          <nav
            v-if="user"
            class="hidden sm:flex items-center gap-2"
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
                  ? 'bg-ink text-white border-ink'
                  : 'border-transparent hover:border-ink',
              ]"
            >
              {{ $t(item.label) }}
            </NuxtLink>
          </nav>
          <UserLogin class="ml-auto" />
        </ClientOnly>
      </div>
      <ClientOnly>
        <nav
          v-if="user"
          class="sm:hidden flex gap-2 px-4 pb-2"
          :aria-label="$t('nav.label')"
        >
          <NuxtLink
            v-for="item in nav"
            :key="item.to"
            :to="item.to"
            :aria-current="isActive(item) ? 'page' : undefined"
            :class="[
              'px-3.5 py-1.5 rounded-[12px] border-2 border-ink font-bold text-sm',
              isActive(item) ? 'bg-ink text-white' : 'bg-white',
            ]"
          >
            {{ $t(item.label) }}
          </NuxtLink>
        </nav>
      </ClientOnly>
    </header>
    <main
      class="flex-1 w-full max-w-[1180px] mx-auto px-4 md:px-8 pt-4 pb-12 md:pt-6 md:pb-20"
    >
      <slot />
    </main>
    <footer class="border-t-2 border-ink/10">
      <div
        :class="[
          'max-w-[1180px] mx-auto px-4 md:px-8 py-6 flex flex-wrap',
          'items-center gap-x-3 gap-y-1 text-sm font-semibold text-ink-muted',
        ]"
      >
        <Logo :size="26" :text="false" />
        <span>{{ $t('footer.text', { year: 2026 }) }}</span>
      </div>
    </footer>
    <ClientOnly>
      <Toasts />
      <ConfirmDialog />
    </ClientOnly>
  </div>
</template>
