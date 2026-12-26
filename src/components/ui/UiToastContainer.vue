<script setup lang="ts">
import { CheckCircle2, Info, Sparkles, X } from 'lucide-vue-next'
import { useToast } from '@/composables/useToast'

const { toasts, dismissToast } = useToast()
</script>

<template>
  <div
    class="pointer-events-none fixed bottom-20 right-4 z-50 flex flex-col gap-2 sm:bottom-6 sm:right-6"
    aria-live="polite"
  >
    <TransitionGroup name="toast">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm text-[var(--text-primary)] shadow-lg"
      >
        <CheckCircle2
          v-if="toast.tone === 'calm'"
          class="h-4 w-4 shrink-0 text-[var(--val-sage)]"
        />
        <Sparkles
          v-else-if="toast.tone === 'warn'"
          class="h-4 w-4 shrink-0 text-[var(--val-terracotta)]"
        />
        <Info v-else class="h-4 w-4 shrink-0 text-[var(--val-slate)]" />
        <span>{{ toast.message }}</span>
        <button
          type="button"
          class="ml-1 rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          aria-label="Dismiss notification"
          @click="dismissToast(toast.id)"
        >
          <X class="h-3.5 w-3.5" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.2s ease;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
</style>
