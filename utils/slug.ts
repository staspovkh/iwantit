// Lists live at the site root (/stas), next to the app's own pages. These
// words are taken by pages or kept for later, so a list can't use them.
export const RESERVED_SLUGS = [
  'my',
  'p',
  'join',
  'login',
  'api',
  'account',
  'saved',
  'add',
  'invitation',
  'nazar-invite',
  'admin',
  'help',
  'about',
  'settings',
  'images',
  'favicon',
]

export const SLUG_PATTERN = '^[a-z0-9_\\-]+$'

export const isReservedSlug = (slug?: string | null) =>
  Boolean(slug) && RESERVED_SLUGS.includes(String(slug).toLowerCase())
