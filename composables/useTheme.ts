export type ThemeChoice = 'system' | 'light' | 'dark'

const THEMES: ThemeChoice[] = ['system', 'light', 'dark']

// Light, dark or the phone's own setting. A cookie rather than localStorage,
// so the server renders <html> with the right class (plugins/theme.ts) and
// the page never flashes the other theme
export function useTheme() {
  const cookie = useCookie<ThemeChoice>('theme', {
    default: () => 'system',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  })
  // Shared state, so the switch and <html> change together
  const state = useState<ThemeChoice>('theme', () =>
    THEMES.includes(cookie.value) ? cookie.value : 'system',
  )
  const theme = computed<ThemeChoice>({
    get: () => state.value,
    set: (value) => {
      state.value = value
      cookie.value = value
    },
  })
  return { theme, themes: THEMES }
}
