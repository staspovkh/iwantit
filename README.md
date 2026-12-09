# iWantIt

A wishlist app. Sign in with Google, create wishlists, add items you want and share a list by its public link so friends can reserve items without spoiling the surprise. The UI is in Ukrainian.

## Features

- Wishlists with drag-and-drop ordering and an optional public share link (by slug)
- Items with name, description, pictures, price and currency, brand, link, priority level and tags
- Item details pre-filled from a product URL (server-side page parsing)
- Reservations: visitors of a public list can reserve an item and leave a message
- Invitations and Google sign-in

## Stack

- [Nuxt 4](https://nuxt.com) and Vue 3, Tailwind CSS 4
- [Supabase](https://supabase.com) for auth and the Postgres database, via `@nuxtjs/supabase`
- Zod and vee-validate for validation
- `@nuxtjs/i18n` (single locale, `uk-UA`, in `i18n/locales/uk-UA.json`)
- Cloudflare Workers for hosting, with Cloudflare Browser Rendering as the link parser's fallback for JS-rendered pages

## Project layout

| Path | What lives there |
| --- | --- |
| `pages/` | Routes: home, login, account, invitation and a public wishlist at `/[wishlistId]` |
| `components/` | UI components (forms, tiles, modals, wishlist and item views) |
| `composables/` | Client state and API calls (`useWishlists`, `useEntities`, `useReservation`, ...) |
| `server/api/` | API routes: wishlist entities (add, get, remove, sort), public lists, reservations, URL parsing |
| `server/middleware/auth.ts` | Attaches the Supabase client and user to each API request and blocks anonymous access outside the public routes |
| `types/` | Shared types, including the generated `database.types.ts` |

## Getting started

Requires Node 22 and npm.

```bash
npm install
npm run dev
```

The dev server runs on http://localhost:3005. The Supabase project URL, its public anon key and the Google client ID are set in `nuxt.config.ts`.

## Database types

`types/database.types.ts` is generated from the Supabase schema. After changing the database, regenerate it:

```bash
npx supabase login   # once, or set SUPABASE_ACCESS_TOKEN
npm run supabase:types
```

The script targets the same Supabase project as `nuxt.config.ts` (`tbzwihzocmryrnxazqng`). If you move to another project, update both.

## Build and deploy

```bash
npm run build                # Node build (Docker / `node .output/server/index.mjs`)
npm run preview              # preview the Node build locally
npm run build:cloudflare     # Cloudflare Workers build
npm run preview:cloudflare   # run the Workers build locally with wrangler
npm run deploy               # build and deploy to Cloudflare Workers
```

Every push to `main` runs `.github/workflows/deploy.yml`, which builds the app and deploys it to Cloudflare Workers with wrangler (config in `wrangler.jsonc`). It needs the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets. Work goes to `develop` first and is merged into `main` to deploy.

On Workers the link parser uses the `BROWSER` binding. Outside Workers (Docker, local dev) it uses the Browser Rendering REST API when `NUXT_CLOUDFLARE_ACCOUNT_ID` and `NUXT_CLOUDFLARE_API_TOKEN` are set, and otherwise skips the browser fallback.

A `Dockerfile` is also included (`npm run docker:build`).
