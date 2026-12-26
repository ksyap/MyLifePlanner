import { ref } from 'vue'

export interface ConfirmOptions {
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'calm' | 'caution'
}

interface ConfirmState extends ConfirmOptions {
  open: boolean
  resolve?: (accepted: boolean) => void
}

const state = ref<ConfirmState>({
  open: false,
  title: '',
  description: '',
  confirmLabel: 'Confirm',
  cancelLabel: 'Cancel',
  tone: 'calm',
})

export function useConfirm() {
  function confirm(options: ConfirmOptions): Promise<boolean> {
    return new Promise((resolve) => {
      state.value = {
        open: true,
        title: options.title,
        description: options.description,
        confirmLabel: options.confirmLabel ?? 'Confirm',
        cancelLabel: options.cancelLabel ?? 'Cancel',
        tone: options.tone ?? 'calm',
        resolve,
      }
    })
  }

  function handleDecision(accepted: boolean) {
    const resolver = state.value.resolve
    state.value.open = false
    state.value.resolve = undefined
    resolver?.(accepted)
  }

  return {
    confirmState: state,
    confirm,
    handleDecision,
  }
}
