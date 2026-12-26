<script setup lang="ts">
import { useConfirm } from '@/composables/useConfirm'
import UiDialog from '@/components/ui/UiDialog.vue'
import UiButton from '@/components/ui/UiButton.vue'

const { confirmState, handleDecision } = useConfirm()
</script>

<template>
  <UiDialog
    :open="confirmState.open"
    :title="confirmState.title"
    max-width="sm"
    @close="handleDecision(false)"
  >
    <p class="text-sm leading-relaxed text-[var(--text-secondary)]">
      {{ confirmState.description }}
    </p>
    <template #footer>
      <UiButton variant="ghost" @click="handleDecision(false)">
        {{ confirmState.cancelLabel }}
      </UiButton>
      <UiButton
        :variant="confirmState.tone === 'caution' ? 'caution' : 'primary'"
        @click="handleDecision(true)"
      >
        {{ confirmState.confirmLabel }}
      </UiButton>
    </template>
  </UiDialog>
</template>
