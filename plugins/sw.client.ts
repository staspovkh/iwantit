// Registers public/sw.js (see there why it exists) once the page has loaded
// and the browser is idle, so it never competes with the first render
export default defineNuxtPlugin(() => {
  catchInstallPrompt()
  if (!('serviceWorker' in navigator)) {
    return
  }
  const register = () =>
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  const idle = () =>
    'requestIdleCallback' in window
      ? requestIdleCallback(register, { timeout: 5000 })
      : setTimeout(register, 2000)
  if (document.readyState === 'complete') {
    idle()
  } else {
    window.addEventListener('load', idle, { once: true })
  }
})
