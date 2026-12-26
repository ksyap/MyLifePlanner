<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ArrowDown, ArrowUp, Check, Pencil, Plus, Trash2 } from 'lucide-vue-next'
import type { MonthlyFocusItem } from '@/types/domain'
import { useAppStore } from '@/stores/appStore'
import { useMonthlyStore } from '@/modules/monthly/monthlyStore'
import { useGoalsStore } from '@/modules/goals/goalsStore'
import { useValuesStore } from '@/modules/values/valuesStore'
import { useHabitsStore } from '@/modules/habits/habitsStore'
import { useTodayStore } from '@/modules/today/todayStore'
import { useToast } from '@/composables/useToast'
import {
  addMonths,
  formatMonthYear,
  getMonthDates,
  getQuarterForMonth,
  getYearMonth,
} from '@/lib/dates'
import { getValueColorTokens } from '@/lib/colors'
import DateNavigator from '@/components/DateNavigator.vue'
import UiCard from '@/components/ui/UiCard.vue'
import UiTabs from '@/components/ui/UiTabs.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiTextarea from '@/components/ui/UiTextarea.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import ValueDot from '@/components/ValueDot.vue'

const appStore = useAppStore()
const monthlyStore = useMonthlyStore()
const goalsStore = useGoalsStore()
const valuesStore = useValuesStore()
const habitsStore = useHabitsStore()
const todayStore = useTodayStore()
const { showToast } = useToast()

const currentMonth = computed(() => getYearMonth(appStore.currentToday))
const selectedMonth = ref(currentMonth.value)

watch(currentMonth, (next) => {
  selectedMonth.value = next
})

const activeTab = ref<'plan' | 'review'>('plan')
const tabs = [
  { value: 'plan', label: 'Plan' },
  { value: 'review', label: 'Review' },
]

const isThisMonth = computed(() => selectedMonth.value === currentMonth.value)
const selectedYear = computed(() => Number(selectedMonth.value.split('-')[0]))
const quarter = computed(() => getQuarterForMonth(selectedMonth.value))
const plan = computed(() => monthlyStore.getPlan(selectedMonth.value))
const review = computed(() => monthlyStore.getReview(selectedMonth.value))

const quarterMilestones = computed(() =>
  goalsStore.getMilestonesForQuarter(quarter.value, selectedYear.value)
)
const monthDates = computed(() => getMonthDates(selectedMonth.value))
const habitStats = computed(() =>
  habitsStore.getConsistencyStats(monthDates.value, appStore.currentToday)
)
const peaceStats = computed(() => todayStore.getAveragePeaceRating(monthDates.value))

// Inline add monthly focus
const isAddingFocus = ref(false)
const newFocusTitle = ref('')
const newFocusGoalId = ref('')
const newFocusValueId = ref('')

function handleAddFocus() {
  if (!newFocusTitle.value.trim()) return
  const linkedGoal = goalsStore.getGoalById(newFocusGoalId.value)
  monthlyStore.addFocusItem(selectedMonth.value, {
    title: newFocusTitle.value,
    goalId: newFocusGoalId.value || undefined,
    valueId: newFocusValueId.value || linkedGoal?.valueId || undefined,
  })
  newFocusTitle.value = ''
  newFocusGoalId.value = ''
  newFocusValueId.value = ''
  isAddingFocus.value = false
  showToast('Monthly focus added')
}

// Inline edit monthly focus
const editingFocusId = ref<string | null>(null)
const editFocusTitle = ref('')
const editFocusGoalId = ref('')
const editFocusValueId = ref('')

function startEditFocus(item: MonthlyFocusItem) {
  editingFocusId.value = item.id
  editFocusTitle.value = item.title
  editFocusGoalId.value = item.goalId ?? ''
  editFocusValueId.value = item.valueId ?? ''
}

function saveEditFocus(itemId: string) {
  if (!editFocusTitle.value.trim()) return
  const linkedGoal = goalsStore.getGoalById(editFocusGoalId.value)
  monthlyStore.updateFocusItem(selectedMonth.value, itemId, {
    title: editFocusTitle.value,
    goalId: editFocusGoalId.value,
    valueId: editFocusValueId.value || linkedGoal?.valueId || '',
  })
  editingFocusId.value = null
  showToast('Monthly focus updated')
}

function getValueScore(valueId: string): number {
  return review.value.valueScores[valueId] ?? 7
}
</script>

<template>
  <div class="space-y-6">
    <header class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <div class="text-xs font-medium uppercase tracking-[0.1em] text-[var(--accent-primary)]">
          Rhythm · {{ quarter }} {{ selectedYear }}
        </div>
        <h1 class="mt-1 font-display text-3xl font-normal text-[var(--text-primary)]">
          {{ formatMonthYear(selectedMonth) }}
        </h1>
        <p class="mt-1 text-sm text-[var(--text-muted)]">
          Step back to notice the wider rhythm of the month.
        </p>
      </div>

      <DateNavigator
        label=""
        current-label="This Month"
        :is-current="isThisMonth"
        @prev="selectedMonth = addMonths(selectedMonth, -1)"
        @today="selectedMonth = currentMonth"
        @next="selectedMonth = addMonths(selectedMonth, 1)"
      />
    </header>

    <UiTabs v-model="activeTab" :tabs="tabs" />

    <!-- PLAN TAB -->
    <div v-if="activeTab === 'plan'" class="space-y-6">
      <UiCard>
        <h2 class="font-display text-lg font-medium text-[var(--text-primary)] mb-3">
          Monthly Theme & Intention
        </h2>
        <div class="grid gap-4 md:grid-cols-[240px_1fr]">
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Theme Word / Phrase
            </label>
            <UiInput
              :model-value="plan.theme"
              placeholder="e.g., Gentle Beginnings"
              @update:model-value="monthlyStore.savePlanMeta(selectedMonth, { theme: $event })"
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Monthly Intention
            </label>
            <UiInput
              :model-value="plan.intention"
              placeholder="How do I want this month to feel?"
              @update:model-value="monthlyStore.savePlanMeta(selectedMonth, { intention: $event })"
            />
          </div>
        </div>
      </UiCard>

      <div class="grid gap-6 lg:grid-cols-2 items-start">
        <!-- Monthly Focus Items (3-5) -->
        <UiCard>
          <div class="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 class="font-display text-lg font-medium text-[var(--text-primary)]">
                Monthly Focus (3–5)
              </h2>
              <p class="text-xs text-[var(--text-muted)]">
                Link to your 2027 Goals where helpful.
              </p>
            </div>
            <UiButton
              v-if="plan.focusItems.length < 5 && !isAddingFocus"
              variant="secondary"
              size="sm"
              @click="isAddingFocus = true"
            >
              <Plus class="h-3.5 w-3.5" />
              <span>Add</span>
            </UiButton>
          </div>

          <ul v-if="plan.focusItems.length > 0" class="space-y-2.5">
            <li
              v-for="(item, idx) in plan.focusItems"
              :key="item.id"
              class="group rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-3"
            >
              <form
                v-if="editingFocusId === item.id"
                class="space-y-2.5"
                @submit.prevent="saveEditFocus(item.id)"
              >
                <UiInput
                  v-model="editFocusTitle"
                  placeholder="Monthly focus title…"
                  required
                />
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <UiSelect v-model="editFocusGoalId">
                    <option value="">Linked Goal (optional)</option>
                    <option v-for="g in goalsStore.goals" :key="g.id" :value="g.id">
                      {{ g.title }}
                    </option>
                  </UiSelect>
                  <UiSelect v-model="editFocusValueId">
                    <option value="">Core Value (auto from goal)</option>
                    <option v-for="v in valuesStore.activeValues" :key="v.id" :value="v.id">
                      {{ v.name }}
                    </option>
                  </UiSelect>
                </div>
                <div class="flex justify-end gap-2">
                  <UiButton variant="ghost" size="sm" @click="editingFocusId = null">Cancel</UiButton>
                  <UiButton type="submit" size="sm">Save</UiButton>
                </div>
              </form>

              <div v-else class="flex items-start gap-3">
                <button
                  type="button"
                  :class="[
                    'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer',
                    item.completed
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                      : 'border-[var(--border-strong)] hover:border-[var(--accent-primary)]',
                  ]"
                  @click="monthlyStore.toggleFocusItem(selectedMonth, item.id)"
                >
                  <Check v-if="item.completed" class="h-3 w-3 stroke-[2.5]" />
                </button>
                <div class="min-w-0 flex-1">
                  <div
                    :class="[
                      'text-sm',
                      item.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]',
                    ]"
                  >
                    {{ item.title }}
                  </div>
                  <div class="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                    <ValueDot v-if="item.valueId" :value-id="item.valueId" show-label />
                    <span
                      v-if="item.goalId && goalsStore.getGoalById(item.goalId)"
                      class="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px]"
                    >
                      {{ goalsStore.getGoalById(item.goalId)?.title }}
                    </span>
                  </div>
                </div>
                <div class="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    :disabled="idx === 0"
                    class="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    title="Move focus up"
                    aria-label="Move focus up"
                    @click="monthlyStore.moveFocusItem(selectedMonth, item.id, 'up')"
                  >
                    <ArrowUp class="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    :disabled="idx === plan.focusItems.length - 1"
                    class="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    title="Move focus down"
                    aria-label="Move focus down"
                    @click="monthlyStore.moveFocusItem(selectedMonth, item.id, 'down')"
                  >
                    <ArrowDown class="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    class="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                    title="Edit focus item"
                    aria-label="Edit focus item"
                    @click="startEditFocus(item)"
                  >
                    <Pencil class="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    class="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--val-terracotta)] cursor-pointer"
                    title="Delete focus item"
                    aria-label="Delete focus item"
                    @click="monthlyStore.deleteFocusItem(selectedMonth, item.id)"
                  >
                    <Trash2 class="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </li>
          </ul>

          <div
            v-else-if="!isAddingFocus"
            class="rounded-xl border border-dashed border-[var(--border-strong)] py-6 px-4 text-center text-sm text-[var(--text-muted)]"
          >
            No monthly focus items yet for {{ formatMonthYear(selectedMonth) }}.
          </div>

          <form
            v-if="isAddingFocus"
            class="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 p-3.5 space-y-2.5"
            @submit.prevent="handleAddFocus"
          >
            <UiInput v-model="newFocusTitle" placeholder="What do you want to focus on this month?" required />
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <UiSelect v-model="newFocusGoalId">
                <option value="">Linked 2027 Goal (optional)</option>
                <option v-for="g in goalsStore.goals" :key="g.id" :value="g.id">
                  {{ g.title }}
                </option>
              </UiSelect>
              <UiSelect v-model="newFocusValueId">
                <option value="">Core Value (auto from goal)</option>
                <option v-for="v in valuesStore.activeValues" :key="v.id" :value="v.id">
                  {{ v.name }}
                </option>
              </UiSelect>
            </div>
            <div class="flex justify-end gap-2">
              <UiButton variant="ghost" size="sm" @click="isAddingFocus = false">Cancel</UiButton>
              <UiButton type="submit" size="sm">Add Focus</UiButton>
            </div>
          </form>
        </UiCard>

        <!-- Active Quarterly Milestones -->
        <UiCard>
          <div class="mb-4">
            <h2 class="font-display text-lg font-medium text-[var(--text-primary)]">
              Active {{ quarter }} {{ selectedYear }} Milestones
            </h2>
            <p class="text-xs text-[var(--text-muted)]">
              Checkpoints scheduled for {{ quarter }} across your {{ selectedYear }} goals.
            </p>
          </div>

          <ul v-if="quarterMilestones.length > 0" class="space-y-2.5">
            <li
              v-for="{ goal, milestone } in quarterMilestones"
              :key="milestone.id"
              class="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-3"
            >
              <button
                type="button"
                :class="[
                  'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer',
                  milestone.completed
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                    : 'border-[var(--border-strong)] hover:border-[var(--accent-primary)]',
                ]"
                @click="goalsStore.toggleMilestone(goal.id, milestone.id, appStore.currentToday)"
              >
                <Check v-if="milestone.completed" class="h-3 w-3 stroke-[2.5]" />
              </button>
              <div class="min-w-0 flex-1">
                <div
                  :class="[
                    'text-sm',
                    milestone.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]',
                  ]"
                >
                  {{ milestone.title }}
                </div>
                <div class="mt-1 flex items-center gap-2 text-xs text-[var(--text-muted)]">
                  <ValueDot v-if="goal.valueId" :value-id="goal.valueId" show-label />
                  <span class="truncate">{{ goal.title }}</span>
                </div>
              </div>
            </li>
          </ul>

          <div
            v-else
            class="rounded-xl border border-dashed border-[var(--border-strong)] py-6 px-4 text-center text-sm text-[var(--text-muted)]"
          >
            No milestones scheduled for {{ quarter }}.
          </div>
        </UiCard>
      </div>
    </div>

    <!-- REVIEW TAB -->
    <div v-else class="space-y-6">
      <div class="grid gap-4 sm:grid-cols-2">
        <UiCard>
          <div class="text-xs text-[var(--text-muted)]">Monthly Habit Consistency</div>
          <div class="mt-1 font-display text-3xl text-[var(--accent-primary)] tabular-nums">
            {{ habitStats.scheduledTotal > 0 ? `${habitStats.percent}%` : '—' }}
          </div>
          <div class="mt-1 text-xs text-[var(--text-muted)]">
            {{ habitStats.showedUpCount }} of {{ habitStats.scheduledTotal }} scheduled days (future dates excluded)
          </div>
        </UiCard>

        <UiCard>
          <div class="text-xs text-[var(--text-muted)]">Average Peace Score</div>
          <div class="mt-1 font-display text-3xl text-[var(--text-primary)] tabular-nums">
            {{ peaceStats.average !== null ? `${peaceStats.average} / 5` : '—' }}
          </div>
          <div class="mt-1 text-xs text-[var(--text-muted)]">
            Across {{ peaceStats.count }} evening check-ins in {{ formatMonthYear(selectedMonth) }}
          </div>
        </UiCard>
      </div>

      <!-- Core Value Alignment Sliders -->
      <UiCard>
        <h2 class="font-display text-lg font-medium text-[var(--text-primary)] mb-1">
          Core Value Alignment (1–10)
        </h2>
        <p class="text-xs text-[var(--text-muted)] mb-5">
          How closely did your days in {{ formatMonthYear(selectedMonth) }} reflect each value?
        </p>

        <div class="space-y-5">
          <div
            v-for="val in valuesStore.activeValues"
            :key="val.id"
            class="space-y-2"
          >
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <span
                  class="h-2.5 w-2.5 rounded-full"
                  :style="{ backgroundColor: getValueColorTokens(val.color).varName }"
                />
                <span class="text-sm font-medium text-[var(--text-primary)]">{{ val.name }}</span>
              </div>
              <span
                class="rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums"
                :style="{
                  backgroundColor: getValueColorTokens(val.color).softVarName,
                  color: getValueColorTokens(val.color).varName,
                }"
              >
                {{ getValueScore(val.id) }} / 10
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              :value="getValueScore(val.id)"
              class="w-full cursor-pointer"
              :style="{ accentColor: getValueColorTokens(val.color).varName }"
              @input="
                monthlyStore.setValueScore(
                  selectedMonth,
                  val.id,
                  Number(($event.target as HTMLInputElement).value)
                )
              "
            />
          </div>
        </div>
      </UiCard>

      <!-- Monthly Reflection Prompts -->
      <UiCard>
        <h2 class="font-display text-lg font-medium text-[var(--text-primary)] mb-4">
          Monthly Reflection
        </h2>
        <div class="grid gap-4 md:grid-cols-2">
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Achievements & Quiet Wins
            </label>
            <UiTextarea
              :model-value="review.achievements"
              :rows="3"
              placeholder="What felt meaningful to complete or begin?"
              @update:model-value="monthlyStore.saveReviewPrompts(selectedMonth, { achievements: $event })"
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Memorable Moments
            </label>
            <UiTextarea
              :model-value="review.memorableMoments"
              :rows="3"
              placeholder="Moments worth remembering years from now…"
              @update:model-value="monthlyStore.saveReviewPrompts(selectedMonth, { memorableMoments: $event })"
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Challenges & Lessons
            </label>
            <UiTextarea
              :model-value="review.challengesLessons"
              :rows="3"
              placeholder="What did this month gently teach you?"
              @update:model-value="monthlyStore.saveReviewPrompts(selectedMonth, { challengesLessons: $event })"
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Notes for Next Month
            </label>
            <UiTextarea
              :model-value="review.notesNextMonth"
              :rows="3"
              placeholder="What do you want to keep light next month?"
              @update:model-value="monthlyStore.saveReviewPrompts(selectedMonth, { notesNextMonth: $event })"
            />
          </div>
        </div>
      </UiCard>
    </div>
  </div>
</template>
