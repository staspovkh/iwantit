// Google One Tap for guests, without the Google script on the critical path:
// accounts.google.com/gsi/client (~70 KB) is loaded only after the visitor's
// first interaction (scroll, tap, key), then the prompt is shown. Signing in
// with the «Увійти» button doesn't need it (OAuth redirect).
type GoogleId = {
  initialize: (_options: Record<string, unknown>) => void
  prompt: () => void
  cancel: () => void
}

const SCRIPT_URL = 'https://accounts.google.com/gsi/client'
const EVENTS = ['pointerdown', 'scroll', 'keydown', 'touchstart'] as const

let scriptPromise: Promise<void> | null = null
const loadScript = () => {
  scriptPromise ||= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      scriptPromise = null
      reject(new Error('gsi'))
    }
    document.head.append(script)
  })
  return scriptPromise
}

const googleId = () =>
  (window as unknown as { google?: { accounts?: { id?: GoogleId } } }).google
    ?.accounts?.id

export const useGoogleOneTap = (onCredential: (_token: string) => void) => {
  const clientId = useRuntimeConfig().public.googleClientId as string
  let armed = false

  const show = async () => {
    disarm()
    try {
      await loadScript()
    } catch {
      return
    }
    const id = googleId()
    id?.initialize({
      client_id: clientId,
      auto_select: true,
      callback: ({ credential }: { credential: string }) =>
        onCredential(credential),
    })
    id?.prompt()
  }
  function disarm() {
    if (armed) {
      EVENTS.forEach((name) => window.removeEventListener(name, show))
      armed = false
    }
  }
  const arm = () => {
    if (import.meta.server || armed || !clientId) {
      return
    }
    armed = true
    EVENTS.forEach((name) =>
      window.addEventListener(name, show, { once: true, passive: true }),
    )
  }

  onBeforeUnmount(() => {
    disarm()
    googleId()?.cancel()
  })

  return { arm, disarm }
}
