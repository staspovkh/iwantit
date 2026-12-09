export type Toast = {
  id: number
  message: string
  type: 'success' | 'error' | 'info'
  action?: { label: string; handler: () => void }
}

let toastId = 0

// Global toasts, rendered once by <Toasts /> in the default layout
export function useToast() {
  const toasts = useState<Toast[]>('toasts', () => [])

  const dismiss = (id: number) => {
    toasts.value = toasts.value.filter((toast) => toast.id !== id)
  }

  const show = (
    message: string,
    options: Partial<Omit<Toast, 'id' | 'message'>> & { timeout?: number } = {},
  ) => {
    const id = ++toastId
    const { timeout = 5000, ...rest } = options
    toasts.value = [
      ...toasts.value,
      { id, message, type: rest.type ?? 'info', action: rest.action },
    ]
    if (import.meta.client && timeout) {
      setTimeout(() => dismiss(id), timeout)
    }
    return id
  }

  return {
    toasts: computed(() => toasts.value),
    show,
    success: (message: string, options?: Parameters<typeof show>[1]) =>
      show(message, { ...options, type: 'success' }),
    error: (message: string, options?: Parameters<typeof show>[1]) =>
      show(message, { ...options, type: 'error' }),
    dismiss,
  }
}
