<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { MoonStar, Check } from 'lucide-vue-next'
import type { ISODate } from '@/types/domain'
import { useTodayStore } from '@/modules/today/todayStore'
import UiCard from '@/components/ui/UiCard.vue'
import UiTextarea from '@/components/ui/UiTextarea.vue'
import UiInput from '@/components/ui/UiInput.vue'

const props = defineProps<{
  date: ISODate
}>()

const todayStore = useTodayStore()

const review = computed(() => todayStore.getReviewForDate(props.date))
const savedIndicator = ref(false)
let savedTimer: number | undefined

function markSaved() {
  savedIndicator.value = true
  window.clearTimeout(savedTimer)
  savedTimer = window.setTimeout(() => {
    savedIndicator.value = false
  }, 1600)
}

watch(
  () => props.date,
  () => {
    savedIndicator.value = false
  }
)

const peaceLevels = [
  { value: 1, label: 'Restless' },
  { value: 2, label: 'Busy' },
  { value: 3, label: 'Steady' },
  { value: 4, label: 'Calm' },
  { value: 5, label: 'Deep Peace' },
]

function setPeace(rating: number) {
  const next = review.value.peaceRating === rating ? null : rating
  todayStore.saveReview(props.date, { peaceRating: next })
  markSaved()
}

function updateField(
  field: 'winPrompt' | 'frictionPrompt' | 'tomorrowFocus',
  value: string
) {
  todayStore.saveReview(props.date, { [field]: value })
  markSaved()
}
</script>

<template>
  <UiCard>
    <div class="flex items-start justify-between gap-3 mb-4">
      <div>
        <h2 class="flex items-center gap-2 text-base font-semibold text-foreground">
          <MoonStar class="size-4 text-primary" />
          <span>Evening Check-In</span>
        </h2>
        <p class="mt-0.5 text-xs text-muted-foreground">
          Three quiet lines to close the day. Saves automatically.
        </p>
      </div>

      <span
        v-if="savedIndicator"
        class="inline-flex items-center gap-1 rounded-md bg-primary/12 px-2.5 py-0.5 text-xs font-medium text-primary"
      >
        <Check class="h-3 w-3" />
        <span>Saved</span>
      </span>
    </div>

    <!-- Peace Rating 1-5 -->
    <div class="mb-5">
      <label class="block text-xs font-medium text-secondary-foreground mb-2">
        How peaceful did today feel?
      </label>
      <div class="grid grid-cols-5 gap-1.5 sm:gap-2">
        <button
          v-for="lvl in peaceLevels"
          :key="lvl.value"
          type="button"
          :aria-pressed="review.peaceRating === lvl.value"
          :class="[
            'flex flex-col items-center justify-center rounded-xl border py-2 px-1 text-center transition-all cursor-pointer',
            review.peaceRating === lvl.value
              ? 'border-primary bg-primary/12 text-primary font-medium'
              : 'border-border bg-background/70 text-secondary-foreground hover:border-input',
          ]"
          @click="setPeace(lvl.value)"
        >
          <span class="text-sm font-semibold tabular-nums">{{ lvl.value }}</span>
          <span class="mt-0.5 text-xs leading-tight hidden sm:block">{{ lvl.label }}</span>
        </button>
      </div>
    </div>

    <!-- 3 Reflection Prompts -->
    <div class="space-y-3.5">
      <div>
        <label class="block text-xs font-medium text-secondary-foreground mb-1.5">
          One win or moment of peace
        </label>
        <UiTextarea
          :model-value="review.winPrompt"
          :rows="2"
          placeholder="What felt quietly good today?"
          @update:model-value="updateField('winPrompt', $event)"
        />
      </div>

      <div>
        <label class="block text-xs font-medium text-secondary-foreground mb-1.5">
          What brought friction?
        </label>
        <UiTextarea
          :model-value="review.frictionPrompt"
          :rows="2"
          placeholder="Notice it gently, without judgement…"
          @update:model-value="updateField('frictionPrompt', $event)"
        />
      </div>

      <div>
        <label class="block text-xs font-medium text-secondary-foreground mb-1.5">
          Tomorrow’s single focus
        </label>
        <UiInput
          :model-value="review.tomorrowFocus"
          placeholder="If only one thing happens tomorrow…"
          @update:model-value="updateField('tomorrowFocus', $event)"
        />
      </div>
    </div>
  </UiCard>
</template>
