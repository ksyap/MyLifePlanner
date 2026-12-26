import { ref } from 'vue'
import { createId } from '@/lib/utils'

export interface ToastItem {
  id: string
  message: string
  tone: 'calm' | 'info' | 'warn'
}

const toasts = ref<ToastItem[]>([])

export function useToast() {
  function showToast(message: string, tone: ToastItem['tone'] = 'calm', durationMs = 2800) {
    const id = createId('toast')
    toasts.value.push({ id, message, tone })
    window.setTimeout(() => {
      dismissToast(id)
    }, durationMs)
  }

  function dismissToast(id: string) {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }

  return {
    toasts,
    showToast,
    dismissToast,
  }
}
