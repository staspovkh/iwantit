<script setup lang="ts">
const { user } = useUser()
const { t } = useI18n()
const route = useRoute()

useHead({
  htmlAttrs: { lang: 'uk' },
  titleTemplate: (title) => (title ? `${title} · iWantIt` : 'iWantIt'),
})
useSeoMeta({
  description: t('landing.description'),
  ogSiteName: 'iWantIt',
  ogType: 'website',
})

const nav = computed(() => [
  { to: '/account', label: 'nav.wishlists', exact: true },
  { to: '/account/tags', label: 'nav.tags' },
])
</script>
<template>
  <div>
    <NuxtLoadingIndicator />
    <header id="siteHeader" class="bg-white shadow-md">
      <div
        class="max-w-[90rem] mx-auto px-4 py-3 md:px-6 md:py-4 flex items-center gap-4 md:gap-6"
      >
        <NuxtLink
          :to="user ? '/account' : '/'"
          class="font-serif font-bold text-xl tracking-wide"
        >
          iWantIt
        </NuxtLink>
        <ClientOnly>
          <nav
            v-if="user"
            class="flex items-center gap-4 text-sm font-semibold"
            :aria-label="$t('nav.label')"
          >
            <NuxtLink
              v-for="item in nav"
              :key="item.to"
              :to="item.to"
              :class="[
                'hover:text-sky-800',
                {
                  'underline underline-offset-4':
                    route.path === item.to ||
                    (!item.exact && route.path.startsWith(item.to)),
                },
              ]"
            >
              {{ $t(item.label) }}
            </NuxtLink>
          </nav>
          <UserLogin class="ml-auto" />
        </ClientOnly>
      </div>
    </header>
    <main class="max-w-[90rem] mx-auto px-4 py-8 md:py-12">
      <slot />
    </main>
    <ClientOnly>
      <Toasts />
      <ConfirmDialog />
    </ClientOnly>
  </div>
</template>
