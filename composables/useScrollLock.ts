const isIosDevice =
  import.meta.client &&
  window.navigator?.userAgent &&
  /iP(ad|hone|od)|MacIntel/.test(window.navigator.userAgent) &&
  window.navigator.maxTouchPoints > 1
let lastScrollPosition = 0
// How many open modals hold the lock: the page unlocks only when the last
// one closes, and a closed modal mounting never unlocks someone else's
let lockCount = 0

// The page doesn't shift sideways when the scrollbar goes away, because
// `scrollbar-gutter: stable` on <html> (main.css) keeps its space reserved
const setScrollLock = () => {
  const { documentElement, body } = document
  documentElement.style.overflow = 'hidden'
  if (isIosDevice) {
    lastScrollPosition = getScrollPosition('top')
    documentElement.style.height = '100dvh'
    body.style.height = '100%'
    body.style.overflow = 'hidden'
    body.scrollTop = lastScrollPosition
  }
}

const clearScrollLock = () => {
  const { documentElement, body } = document
  documentElement.style.overflow = ''
  if (isIosDevice) {
    documentElement.style.height = ''
    body.style.height = ''
    body.style.overflow = ''
    window.scrollTo(0, lastScrollPosition)
  }
}

export function useScrollLock(open: Ref<boolean>) {
  if (!import.meta.client) {
    return
  }
  let locked = false

  const lock = () => {
    if (locked) return
    locked = true
    lockCount += 1
    if (lockCount === 1) {
      setScrollLock()
    }
  }
  const unlock = () => {
    if (!locked) return
    locked = false
    lockCount = Math.max(lockCount - 1, 0)
    if (lockCount === 0) {
      clearScrollLock()
    }
  }

  watch(
    () => open.value,
    (value) => (value ? lock() : unlock()),
    { immediate: true },
  )

  // Pages are kept alive: release the lock while hidden, take it back after
  onActivated(() => {
    if (open.value) lock()
  })
  onDeactivated(unlock)
  onBeforeUnmount(unlock)
}
