<script setup lang="ts">
import { computed } from 'vue'
import { useValuesStore } from '@/modules/values/valuesStore'
import { getValueColorTokens } from '@/lib/colors'

const props = withDefaults(
  defineProps<{
    valueId?: string
    showLabel?: boolean
    pill?: boolean
    size?: 'sm' | 'md'
  }>(),
  {
    showLabel: false,
    pill: false,
    size: 'sm',
  }
)

const valuesStore = useValuesStore()
const value = computed(() => valuesStore.getValueById(props.valueId))
const tokens = computed(() => getValueColorTokens(value.value?.color))
</script>

<template>
  <span
    v-if="value"
    :class="[
      'inline-flex items-center gap-1.5',
      pill
        ? 'value-pill rounded-full px-2.5 py-0.5 text-xs font-medium'
        : 'text-xs text-[var(--text-muted)]',
    ]"
    :style="
      pill
        ? { backgroundColor: tokens.softVarName, color: tokens.varName }
        : undefined
    "
  >
    <span
      :class="['inline-block shrink-0 rounded-full', size === 'sm' ? 'h-2 w-2' : 'h-2.5 w-2.5']"
      :style="{ backgroundColor: tokens.varName }"
      aria-hidden="true"
    />
    <span v-if="showLabel">{{ value.name }}</span>
  </span>
</template>
