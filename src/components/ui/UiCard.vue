<script setup lang="ts">
import { cn } from '@/lib/utils'

const props = withDefaults(
  defineProps<{
    padded?: boolean
    class?: string
  }>(),
  {
    padded: true,
  }
)
</script>

<template>
  <section
    :class="
      cn(
        'rounded-xl border border-border/80 bg-card text-card-foreground shadow-[0_1px_2px_rgba(28,27,25,0.03)] dark:shadow-none transition-colors',
        props.padded && 'p-5',
        props.class
      )
    "
  >
    <slot />
  </section>
</template>
