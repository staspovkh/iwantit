// Chrome's install prompt (Android, desktop). The event fires once, early,
// on any page, so plugins/sw.client.ts catches it and keeps it here until the
// «Як додавати з телефона» page offers its «Встановити» button
type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const promptEvent = shallowRef<InstallPromptEvent | null>(null)
const installed = ref(false)

export const catchInstallPrompt = () => {
  window.addEventListener('beforeinstallprompt', (event) => {
    promptEvent.value = event as InstallPromptEvent
  })
  window.addEventListener('appinstalled', () => {
    promptEvent.value = null
    installed.value = true
  })
}

export function usePwaInstall() {
  const standalone = ref(false)
  onMounted(() => {
    standalone.value =
      matchMedia('(display-mode: standalone)').matches ||
      (navigator as { standalone?: boolean }).standalone === true
  })
  const install = async () => {
    const event = promptEvent.value
    if (!event) {
      return
    }
    await event.prompt()
    const { outcome } = await event.userChoice
    promptEvent.value = null
    installed.value = outcome === 'accepted'
  }
  return {
    canInstall: computed(() => Boolean(promptEvent.value)),
    installed: computed(() => installed.value || standalone.value),
    install,
  }
}
