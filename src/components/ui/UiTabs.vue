<script setup lang="ts">
export interface TabItem {
  value: string
  label: string
  count?: number
}

defineProps<{
  modelValue: string
  tabs: TabItem[]
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()
</script>

<template>
  <div
    class="inline-flex items-center gap-1 rounded-lg border border-border bg-secondary/75 p-1"
    role="tablist"
  >
    <button
      v-for="tab in tabs"
      :key="tab.value"
      type="button"
      role="tab"
      :aria-selected="modelValue === tab.value"
      :class="[
        'inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs sm:text-sm font-medium transition-all cursor-pointer',
        modelValue === tab.value
          ? 'bg-card text-foreground shadow-[0_1px_2px_rgba(28,27,25,0.05)] border border-border/70'
          : 'text-muted-foreground hover:text-foreground border border-transparent',
      ]"
      @click="emit('update:modelValue', tab.value)"
    >
      <span>{{ tab.label }}</span>
      <span
        v-if="tab.count !== undefined"
        class="rounded-md bg-secondary px-1.5 py-0.5 text-[11px] tabular-nums text-muted-foreground"
      >
        {{ tab.count }}
      </span>
    </button>
  </div>
</template>
