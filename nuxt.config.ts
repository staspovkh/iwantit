import tailwindcss from '@tailwindcss/vite'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  devtools: { enabled: false },
  devServer: {
    port: 3005,
  },
  vite: {
    plugins: [tailwindcss()],
  },
  // Old addresses, kept so shared and bookmarked links still work
  routeRules: {
    '/account': { redirect: { to: '/my', statusCode: 301 } },
    '/account/tags': { redirect: { to: '/my/tags', statusCode: 301 } },
    '/account/profile': { redirect: { to: '/my/profiles', statusCode: 301 } },
    '/saved': { redirect: { to: '/my/saved', statusCode: 301 } },
    '/add': { redirect: { to: '/my/add', statusCode: 301 } },
    '/invitation': { redirect: { to: '/p/nazar-invite', statusCode: 301 } },
    '/nazar-invite': { redirect: { to: '/p/nazar-invite', statusCode: 301 } },
  },
  nitro: {
    experimental: {
      openAPI: true,
    },
    // Default preset is node-server (Docker / `node .output/server/index.mjs`).
    // Cloudflare Workers builds set NITRO_PRESET=cloudflare_module.
    cloudflare: {
      nodeCompat: true,
      deployConfig: false,
    },
  },
  runtimeConfig: {
    // Browser Rendering REST API, used by the parse fallback outside Workers.
    // Set via NUXT_CLOUDFLARE_ACCOUNT_ID / NUXT_CLOUDFLARE_API_TOKEN.
    cloudflareAccountId: '',
    cloudflareApiToken: '',
  },
  css: ['~/assets/css/main.css'],

  modules: [
    '@nuxtjs/supabase',
    '@nuxt/eslint',
    '@nuxt/icon',
    '@nuxt/image',
    '@nuxt/scripts',
    'nuxt-vue3-google-signin',
    '@nuxtjs/i18n',
  ],
  supabase: {
    url: 'https://tbzwihzocmryrnxazqng.supabase.co',
    // eslint-disable-next-line max-len
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRiendpaHpvY21yeXJueGF6cW5nIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI2NDc0NjIsImV4cCI6MjA3ODIyMzQ2Mn0.kumV9gC6DGmRMEeABDINHEkR4KjsWk8jhjChNxmINjs',
    redirect: false,
  },
  icon: {
    mode: 'svg',
    componentName: 'NuxtIcon',
  },
  googleSignIn: {
    clientId:
      '64929895773-qrit0c1f2rljcof7jjogb7ik6vg7gdjh.apps.googleusercontent.com',
  },
  i18n: {
    locales: [{ code: 'uk', language: 'uk-UA', file: 'uk-UA.json' }],
    defaultLocale: 'uk',
  },
  experimental: {
    defaults: {
      nuxtLink: {
        activeClass: '',
        exactActiveClass: '',
      },
    },
  },
})
