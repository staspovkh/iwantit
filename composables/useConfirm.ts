type ConfirmRequest = {
  title: string
  message?: string
  confirmLabel?: string
  danger?: boolean
  resolve: (_value: boolean) => void
}

// Promise-based confirmation dialog, rendered once by <ConfirmDialog />
export function useConfirm() {
  const request = useState<ConfirmRequest | null>('confirm', () => null)

  const confirm = (options: Omit<ConfirmRequest, 'resolve'>) =>
    new Promise<boolean>((resolve) => {
      request.value?.resolve(false)
      request.value = { ...options, resolve }
    })

  const answer = (value: boolean) => {
    request.value?.resolve(value)
    request.value = null
  }

  return {
    request: computed(() => request.value),
    confirm,
    answer,
  }
}
