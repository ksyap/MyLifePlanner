<script setup lang="ts">
import type { Component } from 'vue'

defineProps<{
  icon?: Component
  title: string
  description: string
}>()
</script>

<template>
  <div
    class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)]/35 px-6 py-10 text-center"
  >
    <div
      v-if="icon"
      class="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg-surface)] text-[var(--text-muted)] shadow-xs"
    >
      <component :is="icon" class="h-5 w-5" />
    </div>
    <h4 class="font-display text-base font-medium text-[var(--text-primary)]">
      {{ title }}
    </h4>
    <p class="mt-1 max-w-sm text-sm text-[var(--text-muted)]">
      {{ description }}
    </p>
    <div v-if="$slots.action" class="mt-4">
      <slot name="action" />
    </div>
  </div>
</template>
