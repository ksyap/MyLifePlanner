<script setup lang="ts">
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import UiButton from '@/components/ui/UiButton.vue'

withDefaults(
  defineProps<{
    label: string
    sublabel?: string
    currentLabel?: string
    isCurrent?: boolean
  }>(),
  {
    currentLabel: 'Today',
    isCurrent: false,
  }
)

const emit = defineEmits<{
  (e: 'prev'): void
  (e: 'next'): void
  (e: 'today'): void
}>()
</script>

<template>
  <div class="flex flex-wrap items-center gap-2">
    <div class="inline-flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 shadow-xs">
      <UiButton
        variant="ghost"
        size="icon"
        aria-label="Previous period"
        @click="emit('prev')"
      >
        <ChevronLeft class="h-4 w-4" />
      </UiButton>
      <UiButton
        variant="ghost"
        size="sm"
        :class="isCurrent ? 'text-[var(--accent-primary)] font-semibold' : ''"
        @click="emit('today')"
      >
        {{ currentLabel }}
      </UiButton>
      <UiButton
        variant="ghost"
        size="icon"
        aria-label="Next period"
        @click="emit('next')"
      >
        <ChevronRight class="h-4 w-4" />
      </UiButton>
    </div>
    <div v-if="label" class="ml-1">
      <div class="text-sm font-medium text-[var(--text-primary)]">{{ label }}</div>
      <div v-if="sublabel" class="text-xs text-[var(--text-muted)]">{{ sublabel }}</div>
    </div>
  </div>
</template>
