// The picked theme as a class on <html> (assets/css/main.css, dark variant)
// and the matching browser bar colour. With "system" both follow
// prefers-color-scheme.
const BAR = { light: '#F3EEFF', dark: '#0B0819' }

// Server-rendered tags. With "system" the browser picks one by media
function serverMeta(theme: ThemeChoice) {
  if (theme !== 'system')
    return [{ name: 'theme-color', content: BAR[theme] }]
  return [
    {
      name: 'theme-color',
      content: BAR.light,
      media: '(prefers-color-scheme: light)',
    },
    {
      name: 'theme-color',
      content: BAR.dark,
      media: '(prefers-color-scheme: dark)',
    },
  ]
}

export default defineNuxtPlugin(() => {
  const { theme } = useTheme()

  useHead({
    htmlAttrs: {
      class: computed(() =>
        theme.value === 'system' ? undefined : `theme-${theme.value}`,
      ),
    },
  })

  if (import.meta.server) {
    useHead({ meta: serverMeta(theme.value) })
    return
  }

  // In the browser: one plain tag with the colour worked out here. An app
  // installed on Android does not always honour media on theme-color and
  // otherwise keeps the manifest's light bar. Kept up to date when the switch
  // or the phone's own light/dark setting changes
  const query = window.matchMedia('(prefers-color-scheme: dark)')
  const systemDark = ref(query.matches)
  query.addEventListener('change', (e) => {
    systemDark.value = e.matches
  })

  watchEffect(() => {
    const dark =
      theme.value === 'system' ? systemDark.value : theme.value === 'dark'
    const tags = document.head.querySelectorAll('meta[name="theme-color"]')
    const tag = tags[0] ?? document.createElement('meta')
    tags.forEach((t, i) => i > 0 && t.remove())
    tag.setAttribute('name', 'theme-color')
    tag.removeAttribute('media')
    tag.setAttribute('content', dark ? BAR.dark : BAR.light)
    if (!tag.parentNode) document.head.appendChild(tag)
  })
})
