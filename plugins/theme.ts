// The picked theme as a class on <html> (assets/css/main.css, dark variant)
// and the matching browser bar colour. With "system" both follow
// prefers-color-scheme.
const BAR = { light: '#F3EEFF', dark: '#0B0819' }

const followSystem = [
  {
    key: 'theme-color-light',
    name: 'theme-color',
    content: BAR.light,
    media: '(prefers-color-scheme: light)',
  },
  {
    key: 'theme-color-dark',
    name: 'theme-color',
    content: BAR.dark,
    media: '(prefers-color-scheme: dark)',
  },
]

export default defineNuxtPlugin(() => {
  const { theme } = useTheme()
  useHead({
    htmlAttrs: {
      class: computed(() =>
        theme.value === 'system' ? undefined : `theme-${theme.value}`,
      ),
    },
    meta: computed(() => {
      if (theme.value === 'system') return followSystem
      const content = BAR[theme.value]
      return [{ key: 'theme-color-light', name: 'theme-color', content }]
    }),
  })
})
