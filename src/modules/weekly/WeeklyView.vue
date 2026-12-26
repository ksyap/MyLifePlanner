<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ArrowDown, ArrowUp, Check, Pencil, Pin, PinOff, Plus, Trash2, CircleDot } from 'lucide-vue-next'
import type { WeeklyPriority } from '@/types/domain'
import { useAppStore } from '@/stores/appStore'
import { useWeeklyStore } from '@/modules/weekly/weeklyStore'
import { useHabitsStore } from '@/modules/habits/habitsStore'
import { useTodayStore } from '@/modules/today/todayStore'
import { useValuesStore } from '@/modules/values/valuesStore'
import { useGoalsStore } from '@/modules/goals/goalsStore'
import { useToast } from '@/composables/useToast'
import {
  addDays,
  formatDayMonth,
  formatShortDate,
  formatWeekRange,
  getIsoWeekday,
  getShortWeekdayLabel,
  getWeekDates,
  getWeekStart,
  isFutureDate,
  isHabitScheduledForDate,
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
const weeklyStore = useWeeklyStore()
const habitsStore = useHabitsStore()
const todayStore = useTodayStore()
const valuesStore = useValuesStore()
const goalsStore = useGoalsStore()
const { showToast } = useToast()

const currentWeekStart = computed(() => getWeekStart(appStore.currentToday))
const selectedWeekStart = ref(currentWeekStart.value)

watch(currentWeekStart, (next) => {
  selectedWeekStart.value = next
})

const activeTab = ref<'plan' | 'review'>('plan')
const tabs = [
  { value: 'plan', label: 'Plan' },
  { value: 'review', label: 'Review' },
]

const weekDates = computed(() => getWeekDates(selectedWeekStart.value))
const isThisWeek = computed(() => selectedWeekStart.value === currentWeekStart.value)
const plan = computed(() => weeklyStore.getPlan(selectedWeekStart.value))
const review = computed(() => weeklyStore.getReview(selectedWeekStart.value))

const weekActions = computed(() => {
  const start = weekDates.value[0] ?? selectedWeekStart.value
  const end = weekDates.value[6] ?? selectedWeekStart.value
  return habitsStore.getActionsForWeek(start, end, currentWeekStart.value)
})
const habitStats = computed(() =>
  habitsStore.getConsistencyStats(weekDates.value, appStore.currentToday)
)
const peaceStats = computed(() => todayStore.getAveragePeaceRating(weekDates.value))

const pinnedPriorities = computed(() => plan.value.priorities.filter((p) => p.pinned))
const otherPriorities = computed(() => plan.value.priorities.filter((p) => !p.pinned))
const activePinnedPriorityCount = computed(
  () => pinnedPriorities.value.filter((p) => !p.completed).length
)

// Add Weekly Priority inline
const isAddingPriority = ref(false)
const newTitle = ref('')
const newValueId = ref('')
const newGoalId = ref('')
const newActionId = ref('')
const newPinned = ref(true)

function openAddPriority() {
  newPinned.value = activePinnedPriorityCount.value < 3
  isAddingPriority.value = true
}

function handleAddPriority() {
  if (!newTitle.value.trim()) return
  const shouldPin = newPinned.value && activePinnedPriorityCount.value < 3
  weeklyStore.addPriority(selectedWeekStart.value, {
    title: newTitle.value,
    pinned: shouldPin,
    valueId: newValueId.value || undefined,
    goalId: newGoalId.value || undefined,
    actionId: newActionId.value || undefined,
  })
  newTitle.value = ''
  newValueId.value = ''
  newGoalId.value = ''
  newActionId.value = ''
  isAddingPriority.value = false
  showToast(shouldPin ? 'Pinned to Top 3 Weekly Priorities' : 'Weekly priority added')
}

function handleTogglePinPriority(item: WeeklyPriority) {
  const result = weeklyStore.togglePinPriority(selectedWeekStart.value, item.id)
  if (!result.ok) {
    showToast('You already have 3 Top Priorities pinned — keep the week calm.', 'info')
    return
  }
  showToast(result.pinned ? 'Pinned to Top 3' : 'Unpinned from Top 3', 'info')
}

// Inline edit weekly priority
const editingPriorityId = ref<string | null>(null)
const editTitle = ref('')
const editValueId = ref('')
const editGoalId = ref('')

function startEditPriority(item: WeeklyPriority) {
  editingPriorityId.value = item.id
  editTitle.value = item.title
  editValueId.value = item.valueId ?? ''
  editGoalId.value = item.goalId ?? ''
}

function saveEditPriority(priorityId: string) {
  if (!editTitle.value.trim()) return
  weeklyStore.updatePriority(selectedWeekStart.value, priorityId, {
    title: editTitle.value,
    valueId: editValueId.value,
    goalId: editGoalId.value,
  })
  editingPriorityId.value = null
  showToast('Weekly priority updated')
}

// Inline add This Week action
const isAddingWeekAction = ref(false)
const newWeekActionTitle = ref('')
const newWeekActionDueDate = ref('')
const newWeekActionValueId = ref('')

function handleAddWeekAction() {
  if (!newWeekActionTitle.value.trim()) return
  habitsStore.addAction({
    title: newWeekActionTitle.value,
    bucket: 'week',
    dueDate: newWeekActionDueDate.value || undefined,
    valueId: newWeekActionValueId.value || undefined,
    createdAt: appStore.currentToday,
  })
  newWeekActionTitle.value = ''
  newWeekActionDueDate.value = ''
  newWeekActionValueId.value = ''
  isAddingWeekAction.value = false
  showToast('Added to This Week’s Actions')
}

function getHabitColor(valueId?: string) {
  return getValueColorTokens(valuesStore.getValueById(valueId)?.color)
}

function stepWeek(delta: number) {
  selectedWeekStart.value = addDays(selectedWeekStart.value, delta * 7)
}
</script>

<template>
  <div class="space-y-6">
    <header class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <div class="text-xs font-medium uppercase tracking-[0.1em] text-[var(--accent-primary)]">
          Rhythm · Monday–Sunday
        </div>
        <h1 class="mt-1 font-display text-3xl font-normal text-[var(--text-primary)]">
          Weekly {{ activeTab === 'plan' ? 'Plan' : 'Review' }}
        </h1>
        <p class="mt-1 text-sm text-[var(--text-muted)]">
          {{ formatWeekRange(selectedWeekStart) }}
        </p>
      </div>

      <DateNavigator
        label=""
        current-label="This Week"
        :is-current="isThisWeek"
        @prev="stepWeek(-1)"
        @today="selectedWeekStart = currentWeekStart"
        @next="stepWeek(1)"
      />
    </header>

    <UiTabs v-model="activeTab" :tabs="tabs" />

    <!-- PLAN TAB -->
    <div v-if="activeTab === 'plan'" class="space-y-6">
      <!-- Weekly Intention -->
      <UiCard>
        <h2 class="font-display text-lg font-medium text-[var(--text-primary)] mb-1">
          Weekly Intention
        </h2>
        <p class="text-xs text-[var(--text-muted)] mb-3">
          One calm sentence to guide the tone of this week.
        </p>
        <UiInput
          :model-value="plan.intention"
          placeholder="e.g., Protect unhurried mornings and keep afternoons spacious."
          @update:model-value="weeklyStore.setIntention(selectedWeekStart, $event)"
        />
      </UiCard>

      <div class="grid gap-6 lg:grid-cols-2 items-start">
        <!-- Weekly Priorities (Pin up to 3 as Top + more) -->
        <UiCard>
          <div class="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 class="font-display text-lg font-medium text-[var(--text-primary)]">
                Weekly Priorities
              </h2>
              <p class="text-xs text-[var(--text-muted)]">
                Pin up to 3 priorities as this week’s Top Focus.
              </p>
            </div>
            <UiButton
              v-if="!isAddingPriority"
              variant="secondary"
              size="sm"
              @click="openAddPriority"
            >
              <Plus class="h-3.5 w-3.5" />
              <span>Add</span>
            </UiButton>
          </div>

          <div v-if="plan.priorities.length > 0" class="space-y-4">
            <!-- Pinned Top 3 Priorities -->
            <div v-if="pinnedPriorities.length > 0" class="space-y-2">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold uppercase tracking-wider text-primary">
                  Top Priorities
                </span>
                <span class="tabular-nums text-[var(--text-muted)]">
                  {{ activePinnedPriorityCount }} / 3 pinned
                </span>
              </div>

              <ul class="space-y-2.5">
                <li
                  v-for="(item, idx) in pinnedPriorities"
                  :key="item.id"
                  class="group rounded-xl border border-primary/25 bg-primary/6 p-3 transition-colors hover:border-primary/45"
                >
                  <form
                    v-if="editingPriorityId === item.id"
                    class="space-y-2.5"
                    @submit.prevent="saveEditPriority(item.id)"
                  >
                    <UiInput
                      v-model="editTitle"
                      placeholder="Weekly priority…"
                      required
                    />
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <UiSelect v-model="editValueId">
                        <option value="">Core Value (optional)</option>
                        <option v-for="v in valuesStore.activeValues" :key="v.id" :value="v.id">
                          {{ v.name }}
                        </option>
                      </UiSelect>
                      <UiSelect v-model="editGoalId">
                        <option value="">Linked Goal (optional)</option>
                        <option v-for="g in goalsStore.goals" :key="g.id" :value="g.id">
                          {{ g.title }}
                        </option>
                      </UiSelect>
                    </div>
                    <div class="flex justify-end gap-2">
                      <UiButton variant="ghost" size="sm" @click="editingPriorityId = null">Cancel</UiButton>
                      <UiButton type="submit" size="sm">Save</UiButton>
                    </div>
                  </form>

                  <div v-else class="flex items-start gap-3">
                    <button
                      type="button"
                      :class="[
                        'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer',
                        item.completed
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                          : 'border-primary/60 bg-card hover:border-primary',
                      ]"
                      @click="weeklyStore.togglePriority(selectedWeekStart, item.id)"
                    >
                      <Check v-if="item.completed" class="h-3 w-3 stroke-[2.5]" />
                    </button>

                    <div class="min-w-0 flex-1">
                      <div
                        :class="[
                          'text-sm font-medium',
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
                          Goal: {{ goalsStore.getGoalById(item.goalId)?.title }}
                        </span>
                      </div>
                    </div>

                    <div class="flex items-center gap-0.5">
                      <button
                        type="button"
                        class="rounded-lg p-1 text-primary hover:bg-card/80 cursor-pointer"
                        title="Unpin from Top Priorities"
                        aria-label="Unpin from Top Priorities"
                        @click="handleTogglePinPriority(item)"
                      >
                        <PinOff class="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        :disabled="idx === 0"
                        class="rounded-lg p-1 text-[var(--text-muted)] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-card/80 hover:text-[var(--text-primary)] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                        title="Move priority up"
                        aria-label="Move priority up"
                        @click="
                          weeklyStore.movePriority(
                            selectedWeekStart,
                            item.id,
                            'up',
                            pinnedPriorities.map((p) => p.id)
                          )
                        "
                      >
                        <ArrowUp class="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        :disabled="idx === pinnedPriorities.length - 1"
                        class="rounded-lg p-1 text-[var(--text-muted)] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-card/80 hover:text-[var(--text-primary)] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                        title="Move priority down"
                        aria-label="Move priority down"
                        @click="
                          weeklyStore.movePriority(
                            selectedWeekStart,
                            item.id,
                            'down',
                            pinnedPriorities.map((p) => p.id)
                          )
                        "
                      >
                        <ArrowDown class="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        class="rounded-lg p-1 text-[var(--text-muted)] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-card/80 hover:text-[var(--text-primary)] cursor-pointer"
                        title="Edit weekly priority"
                        aria-label="Edit weekly priority"
                        @click="startEditPriority(item)"
                      >
                        <Pencil class="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        class="rounded-lg p-1 text-[var(--text-muted)] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-card/80 hover:text-[var(--val-terracotta)] cursor-pointer"
                        title="Remove weekly priority"
                        aria-label="Remove weekly priority"
                        @click="weeklyStore.deletePriority(selectedWeekStart, item.id)"
                      >
                        <Trash2 class="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </li>
              </ul>
            </div>

            <!-- Other Weekly Priorities -->
            <div v-if="otherPriorities.length > 0" class="space-y-2">
              <div
                v-if="pinnedPriorities.length > 0"
                class="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)] pt-1"
              >
                Other Weekly Priorities
              </div>

              <ul class="space-y-2.5">
                <li
                  v-for="(item, idx) in otherPriorities"
                  :key="item.id"
                  class="group rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-3 transition-colors"
                >
                  <form
                    v-if="editingPriorityId === item.id"
                    class="space-y-2.5"
                    @submit.prevent="saveEditPriority(item.id)"
                  >
                    <UiInput
                      v-model="editTitle"
                      placeholder="Weekly priority…"
                      required
                    />
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <UiSelect v-model="editValueId">
                        <option value="">Core Value (optional)</option>
                        <option v-for="v in valuesStore.activeValues" :key="v.id" :value="v.id">
                          {{ v.name }}
                        </option>
                      </UiSelect>
                      <UiSelect v-model="editGoalId">
                        <option value="">Linked Goal (optional)</option>
                        <option v-for="g in goalsStore.goals" :key="g.id" :value="g.id">
                          {{ g.title }}
                        </option>
                      </UiSelect>
                    </div>
                    <div class="flex justify-end gap-2">
                      <UiButton variant="ghost" size="sm" @click="editingPriorityId = null">Cancel</UiButton>
                      <UiButton type="submit" size="sm">Save</UiButton>
                    </div>
                  </form>

                  <div v-else class="flex items-start gap-3">
                    <button
                      type="button"
                      :class="[
                        'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer',
                        item.completed
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                          : 'border-[var(--border-strong)] hover:border-[var(--accent-primary)]',
                      ]"
                      @click="weeklyStore.togglePriority(selectedWeekStart, item.id)"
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
                          Goal: {{ goalsStore.getGoalById(item.goalId)?.title }}
                        </span>
                      </div>
                    </div>

                    <div class="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      <button
                        v-if="!item.completed"
                        type="button"
                        class="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-primary cursor-pointer"
                        title="Pin to Top Priorities (up to 3)"
                        aria-label="Pin to Top Priorities"
                        @click="handleTogglePinPriority(item)"
                      >
                        <Pin class="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        :disabled="idx === 0"
                        class="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                        title="Move priority up"
                        aria-label="Move priority up"
                        @click="
                          weeklyStore.movePriority(
                            selectedWeekStart,
                            item.id,
                            'up',
                            otherPriorities.map((p) => p.id)
                          )
                        "
                      >
                        <ArrowUp class="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        :disabled="idx === otherPriorities.length - 1"
                        class="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                        title="Move priority down"
                        aria-label="Move priority down"
                        @click="
                          weeklyStore.movePriority(
                            selectedWeekStart,
                            item.id,
                            'down',
                            otherPriorities.map((p) => p.id)
                          )
                        "
                      >
                        <ArrowDown class="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        class="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                        title="Edit weekly priority"
                        aria-label="Edit weekly priority"
                        @click="startEditPriority(item)"
                      >
                        <Pencil class="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        class="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--val-terracotta)] cursor-pointer"
                        title="Remove weekly priority"
                        aria-label="Remove weekly priority"
                        @click="weeklyStore.deletePriority(selectedWeekStart, item.id)"
                      >
                        <Trash2 class="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </li>
              </ul>
            </div>
          </div>

          <div
            v-else-if="!isAddingPriority"
            class="rounded-xl border border-dashed border-[var(--border-strong)] py-6 px-4 text-center text-sm text-[var(--text-muted)]"
          >
            No weekly priorities yet. Add priorities and pin up to 3 as Top Focus.
          </div>

          <form
            v-if="isAddingPriority"
            class="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 p-3.5 space-y-2.5"
            @submit.prevent="handleAddPriority"
          >
            <UiInput v-model="newTitle" placeholder="Weekly priority…" required />
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <UiSelect v-model="newValueId">
                <option value="">Core Value (optional)</option>
                <option v-for="v in valuesStore.activeValues" :key="v.id" :value="v.id">
                  {{ v.name }}
                </option>
              </UiSelect>
              <UiSelect v-model="newGoalId">
                <option value="">Linked Goal (optional)</option>
                <option v-for="g in goalsStore.goals" :key="g.id" :value="g.id">
                  {{ g.title }}
                </option>
              </UiSelect>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2">
              <label
                v-if="activePinnedPriorityCount < 3"
                class="inline-flex items-center gap-1.5 text-xs text-foreground cursor-pointer"
              >
                <input
                  v-model="newPinned"
                  type="checkbox"
                  class="accent-primary h-3.5 w-3.5 cursor-pointer"
                />
                <span>Pin to Top Priorities</span>
              </label>
              <span v-else />
              <div class="flex justify-end gap-2">
                <UiButton variant="ghost" size="sm" @click="isAddingPriority = false">Cancel</UiButton>
                <UiButton type="submit" size="sm">Add Priority</UiButton>
              </div>
            </div>
          </form>
        </UiCard>

        <!-- Actions from This Week Bucket -->
        <UiCard>
          <div class="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 class="font-display text-lg font-medium text-[var(--text-primary)]">
                This Week’s Actions
              </h2>
              <p class="text-xs text-[var(--text-muted)]">
                Synced live with your “This Week” bucket in Actions.
              </p>
            </div>
            <UiButton
              v-if="!isAddingWeekAction"
              variant="secondary"
              size="sm"
              @click="isAddingWeekAction = true"
            >
              <Plus class="h-3.5 w-3.5" />
              <span>Add</span>
            </UiButton>
          </div>

          <ul v-if="weekActions.length > 0" class="space-y-2">
            <li
              v-for="act in weekActions"
              :key="act.id"
              class="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 px-3.5 py-2.5"
            >
              <button
                type="button"
                :class="[
                  'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer',
                  act.completed
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                    : 'border-[var(--border-strong)] hover:border-[var(--accent-primary)]',
                ]"
                @click="habitsStore.toggleAction(act.id, appStore.currentToday)"
              >
                <Check v-if="act.completed" class="h-3 w-3 stroke-[2.5]" />
              </button>
              <div class="min-w-0 flex-1">
                <div
                  :class="[
                    'text-sm',
                    act.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]',
                  ]"
                >
                  {{ act.title }}
                </div>
                <div
                  v-if="act.valueId || act.dueDate"
                  class="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]"
                >
                  <ValueDot v-if="act.valueId" :value-id="act.valueId" show-label />
                  <span v-if="act.dueDate" class="tabular-nums">
                    Target: {{ formatShortDate(act.dueDate) }}
                  </span>
                </div>
              </div>
            </li>
          </ul>

          <div
            v-else-if="!isAddingWeekAction"
            class="rounded-xl border border-dashed border-[var(--border-strong)] py-6 px-4 text-center text-sm text-[var(--text-muted)]"
          >
            No actions currently in the “This Week” bucket.
          </div>

          <form
            v-if="isAddingWeekAction"
            class="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 p-3.5 space-y-2.5"
            @submit.prevent="handleAddWeekAction"
          >
            <UiInput v-model="newWeekActionTitle" placeholder="Task for this week…" required />
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <UiInput v-model="newWeekActionDueDate" type="date" aria-label="Optional target date" />
              <UiSelect v-model="newWeekActionValueId">
                <option value="">Core Value (optional)</option>
                <option v-for="v in valuesStore.activeValues" :key="v.id" :value="v.id">
                  {{ v.name }}
                </option>
              </UiSelect>
            </div>
            <div class="flex justify-end gap-2">
              <UiButton variant="ghost" size="sm" @click="isAddingWeekAction = false">Cancel</UiButton>
              <UiButton type="submit" size="sm">Add Action</UiButton>
            </div>
          </form>
        </UiCard>
      </div>
    </div>

    <!-- REVIEW TAB -->
    <div v-else class="space-y-6">
      <!-- Calm Summary Metrics -->
      <div class="grid gap-4 sm:grid-cols-3">
        <UiCard>
          <div class="text-xs text-[var(--text-muted)]">Average Peace Rating</div>
          <div class="mt-1 font-display text-2xl text-[var(--text-primary)] tabular-nums">
            {{ peaceStats.average !== null ? `${peaceStats.average} / 5` : '—' }}
          </div>
          <div class="mt-0.5 text-xs text-[var(--text-muted)]">
            {{ peaceStats.count }} daily check-in{{ peaceStats.count === 1 ? '' : 's' }} logged
          </div>
        </UiCard>

        <UiCard>
          <div class="text-xs text-[var(--text-muted)]">Gentle Habit Rhythm</div>
          <div class="mt-1 font-display text-2xl text-[var(--accent-primary)] tabular-nums">
            {{ habitStats.scheduledTotal > 0 ? `${habitStats.percent}%` : '—' }}
          </div>
          <div class="mt-0.5 text-xs text-[var(--text-muted)]">
            {{ habitStats.completedCount }} full · {{ habitStats.mvdCount }} MVD of
            {{ habitStats.scheduledTotal }} scheduled
          </div>
        </UiCard>

        <UiCard>
          <div class="text-xs text-[var(--text-muted)]">Weekly Priorities</div>
          <div class="mt-1 font-display text-2xl text-[var(--text-primary)] tabular-nums">
            {{ plan.priorities.filter((p) => p.completed).length }} / {{ plan.priorities.length }}
          </div>
          <div class="mt-0.5 text-xs text-[var(--text-muted)]">
            Progress, never perfection
          </div>
        </UiCard>
      </div>

      <!-- 7-Day Habit Dot Matrix -->
      <UiCard>
        <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 class="font-display text-lg font-medium text-[var(--text-primary)]">
              7-Day Habit Rhythm
            </h2>
            <p class="text-xs text-[var(--text-muted)]">
              Tap any scheduled dot to gently update. Future days are excluded from statistics.
            </p>
          </div>
          <div class="flex items-center gap-3 text-xs text-[var(--text-muted)]">
            <span class="inline-flex items-center gap-1">
              <span class="h-2.5 w-2.5 rounded-full border border-[var(--border-strong)]" />
              Open
            </span>
            <span class="inline-flex items-center gap-1">
              <span class="h-2.5 w-2.5 rounded-full border border-dashed border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]" />
              MVD
            </span>
            <span class="inline-flex items-center gap-1">
              <span class="h-2.5 w-2.5 rounded-full bg-[var(--accent-primary)]" />
              Done
            </span>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[540px] border-collapse">
            <thead>
              <tr class="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                <th class="py-2 pr-4 text-left font-medium">Habit</th>
                <th
                  v-for="d in weekDates"
                  :key="d"
                  class="py-2 px-1.5 text-center font-medium"
                >
                  <div :class="d === appStore.currentToday ? 'text-[var(--accent-primary)] font-semibold' : ''">
                    {{ getShortWeekdayLabel(getIsoWeekday(d)) }}
                  </div>
                  <div class="text-[10px] opacity-75 tabular-nums">{{ formatDayMonth(d) }}</div>
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[var(--border-subtle)]/60">
              <tr v-for="habit in habitsStore.activeHabits" :key="habit.id">
                <td class="py-3 pr-4">
                  <div class="flex items-center gap-2">
                    <ValueDot v-if="habit.valueId" :value-id="habit.valueId" />
                    <span class="text-sm text-[var(--text-primary)]">{{ habit.title }}</span>
                  </div>
                </td>
                <td
                  v-for="d in weekDates"
                  :key="d"
                  class="py-2.5 px-1.5 text-center"
                >
                  <div v-if="isHabitScheduledForDate(habit, d)" class="flex justify-center">
                    <button
                      type="button"
                      :class="[
                        'flex h-7 w-7 items-center justify-center rounded-full transition-all cursor-pointer',
                        isFutureDate(d, appStore.currentToday) ? 'opacity-45' : '',
                      ]"
                      :title="`${habit.title} on ${d}`"
                      :style="
                        habitsStore.getHabitStatus(habit.id, d) === 'completed'
                          ? {
                              backgroundColor: getHabitColor(habit.valueId).varName,
                              color: 'var(--accent-primary-fg)',
                            }
                          : habitsStore.getHabitStatus(habit.id, d) === 'mvd'
                            ? {
                                backgroundColor: getHabitColor(habit.valueId).softVarName,
                                border: `1.5px dashed ${getHabitColor(habit.valueId).varName}`,
                                color: getHabitColor(habit.valueId).varName,
                              }
                            : {
                                border: '1.5px solid var(--border-strong)',
                              }
                      "
                      @click="habitsStore.cycleHabitStatus(habit.id, d, 'forward')"
                    >
                      <Check
                        v-if="habitsStore.getHabitStatus(habit.id, d) === 'completed'"
                        class="h-3.5 w-3.5 stroke-[2.5]"
                      />
                      <CircleDot
                        v-else-if="habitsStore.getHabitStatus(habit.id, d) === 'mvd'"
                        class="h-3.5 w-3.5"
                      />
                    </button>
                  </div>
                  <span v-else class="text-xs text-[var(--text-muted)]/35">·</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </UiCard>

      <!-- Weekly Reflection Prompts -->
      <UiCard>
        <h2 class="font-display text-lg font-medium text-[var(--text-primary)] mb-1">
          Weekly Reflection
        </h2>
        <p class="text-xs text-[var(--text-muted)] mb-4">
          Saved automatically for the week of {{ formatWeekRange(selectedWeekStart) }}.
        </p>

        <div class="space-y-4">
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              What felt effortless?
            </label>
            <UiTextarea
              :model-value="review.effortlessPrompt"
              :rows="3"
              placeholder="Notice routines or moments that flowed naturally…"
              @update:model-value="weeklyStore.saveReview(selectedWeekStart, { effortlessPrompt: $event })"
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Where did stress creep in?
            </label>
            <UiTextarea
              :model-value="review.stressPrompt"
              :rows="3"
              placeholder="Observe gently without self-criticism…"
              @update:model-value="weeklyStore.saveReview(selectedWeekStart, { stressPrompt: $event })"
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Notes to carry into next week
            </label>
            <UiTextarea
              :model-value="review.carryForwardPrompt"
              :rows="3"
              placeholder="One gentle adjustment for the coming week…"
              @update:model-value="weeklyStore.saveReview(selectedWeekStart, { carryForwardPrompt: $event })"
            />
          </div>
        </div>
      </UiCard>
    </div>
  </div>
</template>
