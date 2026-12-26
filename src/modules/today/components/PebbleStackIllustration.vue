<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  /** 0 to 100 overall completion percentage */
  progress: number
}>()

// Each pebble gently brightens as progress crosses 25%, 50%, 75%, 100%
const pebbleLevels = computed(() => [
  { id: 'sage', active: props.progress >= 15, opacity: props.progress >= 15 ? 1 : 0.72 },
  { id: 'blush', active: props.progress >= 40, opacity: props.progress >= 40 ? 1 : 0.72 },
  { id: 'terracotta', active: props.progress >= 65, opacity: props.progress >= 65 ? 1 : 0.72 },
  { id: 'sand', active: props.progress >= 90, opacity: props.progress >= 90 ? 1 : 0.72 },
])
</script>

<template>
  <div
    class="relative flex items-center justify-center select-none"
    :aria-label="`Stacked pebble illustration reflecting ${progress}% daily rhythm`"
  >
    <svg
      viewBox="0 0 180 148"
      class="w-36 sm:w-44 h-auto drop-shadow-[0_6px_14px_rgba(30,28,26,0.08)]"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <!-- Soft ground shadow -->
      <ellipse cx="90" cy="138" rx="64" ry="6" fill="currentColor" class="text-foreground/10" />

      <!-- 1. Bottom Pebble: Sage / Mint (#8FBFA8) -->
      <g
        class="transition-all duration-500"
        :style="{ opacity: pebbleLevels[0].opacity }"
      >
        <path
          d="M24 114 C22 96, 46 88, 92 89 C138 90, 160 98, 158 115 C156 131, 132 136, 89 136 C46 136, 26 130, 24 114 Z"
          fill="#8FBFA8"
        />
        <path
          d="M44 102 C60 95, 92 94, 118 97"
          stroke="#FFFFFF"
          stroke-opacity="0.35"
          stroke-width="3"
          stroke-linecap="round"
        />
      </g>

      <!-- 2. Second Pebble: Blush / Coral Pink (#E8A0A8) -->
      <g
        class="transition-all duration-500"
        :style="{ opacity: pebbleLevels[1].opacity }"
      >
        <path
          d="M39 81 C37 66, 58 58, 91 59 C125 60, 143 68, 141 82 C139 95, 119 98, 90 98 C60 98, 41 94, 39 81 Z"
          fill="#E8A0A8"
        />
        <path
          d="M56 70 C70 65, 94 64, 114 67"
          stroke="#FFFFFF"
          stroke-opacity="0.35"
          stroke-width="2.5"
          stroke-linecap="round"
        />
      </g>

      <!-- 3. Third Pebble: Terracotta / Apricot (#E89B72) -->
      <g
        class="transition-all duration-500"
        :style="{ opacity: pebbleLevels[2].opacity }"
      >
        <path
          d="M54 51 C53 38, 70 32, 92 33 C115 34, 129 41, 127 52 C125 62, 110 65, 90 65 C70 65, 55 61, 54 51 Z"
          fill="#E89B72"
        />
        <path
          d="M68 42 C78 38, 95 38, 108 40"
          stroke="#FFFFFF"
          stroke-opacity="0.35"
          stroke-width="2.2"
          stroke-linecap="round"
        />
      </g>

      <!-- 4. Top Pebble: Warm Sand / Stone (#D6CFC7) -->
      <g
        class="transition-all duration-500"
        :style="{ opacity: pebbleLevels[3].opacity }"
      >
        <path
          d="M68 25 C67 14, 79 9, 93 10 C107 11, 116 17, 114 26 C112 34, 102 36, 90 36 C78 36, 69 33, 68 25 Z"
          fill="#D6CFC7"
        />
        <path
          d="M78 18 C85 15, 95 15, 102 17"
          stroke="#FFFFFF"
          stroke-opacity="0.45"
          stroke-width="2"
          stroke-linecap="round"
        />
      </g>
    </svg>
  </div>
</template>
