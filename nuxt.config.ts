import tailwindcss from '@tailwindcss/vite'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  devtools: { enabled: false },
  devServer: {
    port: 3005,
  },
  hooks: {
    // The module's client plugin loads Supabase on every page; our own
    // plugins/supabase.client.ts loads it only when it is needed
    'app:resolve'(app) {
      app.plugins = app.plugins.filter(
        (plugin) =>
          !plugin.src
            .replace(/\\/g, '/')
            .includes('@nuxtjs/supabase/dist/runtime/plugins/supabase.client'),
      )
    },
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
    // Cloudflare R2 (S3 API) for our own wish photos, bucket served at
    // img.iwantit.com.ua (server/utils/itemPicture.ts). Set via
    // NUXT_R2_ACCOUNT_ID / NUXT_R2_ACCESS_KEY_ID / NUXT_R2_SECRET_ACCESS_KEY;
    // without them pictures stay as the shop's own addresses
    r2AccountId: '',
    r2AccessKeyId: '',
    r2SecretAccessKey: '',
    r2Bucket: 'iwantit-pictures',
    public: {
      // Google One Tap (composables/useGoogleOneTap.ts)
      googleClientId:
        '64929895773-qrit0c1f2rljcof7jjogb7ik6vg7gdjh.apps.googleusercontent.com',
    },
  },
  css: ['~/assets/css/main.css'],

  modules: [
    '@nuxtjs/supabase',
    '@nuxt/eslint',
    '@nuxt/fonts',
    '@nuxt/image',
    '@nuxt/scripts',
    '@nuxtjs/i18n',
  ],
  supabase: {
    url: 'https://tbzwihzocmryrnxazqng.supabase.co',
    // eslint-disable-next-line max-len
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRiendpaHpvY21yeXJueGF6cW5nIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI2NDc0NjIsImV4cCI6MjA3ODIyMzQ2Mn0.kumV9gC6DGmRMEeABDINHEkR4KjsWk8jhjChNxmINjs',
    redirect: false,
  },
  // Wish photos are resized by Cloudflare Image Transformations on our zone
  // (components/ItemPicture). The zone allows any origin as a source; the
  // free plan has 5,000 unique transformations a month, past that new ones
  // fail and the picture falls back to its icon
  image: {
    cloudflare: {
      baseURL: 'https://iwantit.com.ua',
    },
  },
  // Google fonts downloaded at build time and served from our domain: no
  // render-blocking third-party CSS, and metric-matched fallbacks, so the
  // swap doesn't shift the layout. The two main families are preloaded so
  // the swap from the fallback isn't visible; everything else is left to
  // the browser (on slow mobile connections preloads compete with the CSS
  // and JS, so keep this list short)
  fonts: {
    processCSSVariables: true,
    defaults: {
      subsets: ['cyrillic', 'latin'],
      preload: false,
    },
    families: [
      {
        name: 'Onest',
        provider: 'fontsource',
        preload: true,
        weights: ['400 800'],
      },
      {
        name: 'Unbounded',
        provider: 'fontsource',
        preload: true,
        weights: ['500 800'],
      },
      // Invitation page only: declared, downloaded just where it's used
      { name: 'Great Vibes', provider: 'fontsource', weights: [400] },
    ],
  },
  i18n: {
    locales: [{ code: 'uk', language: 'uk-UA', file: 'uk-UA.json' }],
    defaultLocale: 'uk',
    // No <i18n-t> and friends in the app: leave them out of the bundle
    bundle: { fullInstall: false },
  },
  // All CSS (Tailwind + components) goes inline into the HTML, so no
  // stylesheet request blocks the first paint
  features: {
    inlineStyles: true,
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
