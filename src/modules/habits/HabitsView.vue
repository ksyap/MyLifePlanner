<script setup lang="ts">
import { ref } from 'vue'
import {
  Plus,
  Pencil,
  Trash2,
  Archive,
  ArchiveRestore,
  Repeat,
  Clock,
} from 'lucide-vue-next'
import type { Habit, HabitFrequency, WeekdayNumber } from '@/types/domain'
import { useHabitsStore } from '@/modules/habits/habitsStore'
import { useValuesStore } from '@/modules/values/valuesStore'
import { useGoalsStore } from '@/modules/goals/goalsStore'
import { useAppStore } from '@/stores/appStore'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { getDailyTimeSlots, getShortWeekdayLabel } from '@/lib/dates'
import UiCard from '@/components/ui/UiCard.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiEmptyState from '@/components/ui/UiEmptyState.vue'
import ValueDot from '@/components/ValueDot.vue'

const habitsStore = useHabitsStore()
const valuesStore = useValuesStore()
const goalsStore = useGoalsStore()
const appStore = useAppStore()
const { showToast } = useToast()
const { confirm } = useConfirm()

const allWeekdays: WeekdayNumber[] = [1, 2, 3, 4, 5, 6, 7]
const timeSlots = getDailyTimeSlots()
const durationOptions = [
  { value: '30', label: '30 min' },
  { value: '60', label: '1 hour' },
  { value: '90', label: '1.5 hours' },
  { value: '120', label: '2 hours' },
]

function formatFrequency(habit: Habit): string {
  if (habit.frequency === 'daily') return 'Every day'
  if (habit.frequency === 'weekdays') return 'Weekdays (Mon–Fri)'
  if (habit.frequency === 'weekends') return 'Weekends (Sat–Sun)'
  const days = (habit.customDays ?? []).map(getShortWeekdayLabel).join(', ')
  return days || 'Custom days'
}

const habitDialogOpen = ref(false)
const editingHabitId = ref<string | null>(null)
const hTitle = ref('')
const hValueId = ref('')
const hGoalId = ref('')
const hFullTarget = ref('')
const hMvdLabel = ref('')
const hFrequency = ref<HabitFrequency>('daily')
const hCustomDays = ref<WeekdayNumber[]>([1, 3, 5])
const hPreferredTime = ref('')
const hDurationMinutes = ref('30')

function openAddHabit() {
  editingHabitId.value = null
  hTitle.value = ''
  hValueId.value = valuesStore.activeValues[0]?.id ?? ''
  hGoalId.value = ''
  hFullTarget.value = ''
  hMvdLabel.value = ''
  hFrequency.value = 'daily'
  hCustomDays.value = [1, 3, 5]
  hPreferredTime.value = ''
  hDurationMinutes.value = '30'
  habitDialogOpen.value = true
}

function openEditHabit(habit: Habit) {
  editingHabitId.value = habit.id
  hTitle.value = habit.title
  hValueId.value = habit.valueId ?? ''
  hGoalId.value = habit.goalId ?? ''
  hFullTarget.value = habit.fullTarget
  hMvdLabel.value = habit.mvdLabel
  hFrequency.value = habit.frequency
  hCustomDays.value = habit.customDays ? [...habit.customDays] : [1, 3, 5]
  hPreferredTime.value = habit.preferredTime ?? ''
  hDurationMinutes.value = String(habit.durationMinutes ?? 30)
  habitDialogOpen.value = true
}

function toggleCustomDay(day: WeekdayNumber) {
  if (hCustomDays.value.includes(day)) {
    if (hCustomDays.value.length > 1) {
      hCustomDays.value = hCustomDays.value.filter((d) => d !== day)
    }
  } else {
    hCustomDays.value = [...hCustomDays.value, day].sort((a, b) => a - b)
  }
}

function saveHabit() {
  if (!hTitle.value.trim()) return
  const payload = {
    title: hTitle.value,
    valueId: hValueId.value || undefined,
    goalId: hGoalId.value || undefined,
    fullTarget: hFullTarget.value || 'Full gentle practice',
    mvdLabel: hMvdLabel.value || '5-minute gentle version',
    frequency: hFrequency.value,
    customDays: hFrequency.value === 'custom' ? hCustomDays.value : undefined,
    preferredTime: hPreferredTime.value || undefined,
    durationMinutes: hPreferredTime.value ? Number(hDurationMinutes.value) || 30 : undefined,
  }
  if (editingHabitId.value) {
    habitsStore.updateHabit(editingHabitId.value, payload)
    showToast('Habit updated')
  } else {
    habitsStore.addHabit({ ...payload, createdAt: appStore.currentToday })
    showToast('Habit created')
  }
  habitDialogOpen.value = false
}

async function handleDeleteHabit(habit: Habit) {
  const ok = await confirm({
    title: `Delete "${habit.title}"?`,
    description: 'This removes the habit and its historical check-ins.',
    confirmLabel: 'Delete Habit',
    tone: 'caution',
  })
  if (!ok) return
  habitsStore.deleteHabit(habit.id)
  showToast('Habit deleted', 'info')
}
</script>

<template>
  <div class="space-y-6">
    <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div class="text-xs font-medium uppercase tracking-[0.1em] text-[var(--accent-primary)]">
          Direction · Repeatable Systems
        </div>
        <h1 class="mt-1 font-display text-3xl font-normal text-[var(--text-primary)]">
          Habits
        </h1>
        <p class="mt-1 text-sm text-[var(--text-muted)]">
          Gentle repeatable rhythms — each paired with a kind Minimum Viable Day fallback.
        </p>
      </div>

      <UiButton @click="openAddHabit">
        <Plus class="h-4 w-4" />
        <span>New Habit</span>
      </UiButton>
    </header>

    <div class="space-y-4">
      <div v-if="habitsStore.activeHabits.length > 0" class="grid gap-4 md:grid-cols-2">
        <UiCard v-for="habit in habitsStore.activeHabits" :key="habit.id">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2 mb-1">
                <ValueDot v-if="habit.valueId" :value-id="habit.valueId" show-label pill />
                <span class="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs text-[var(--text-muted)]">
                  {{ formatFrequency(habit) }}
                </span>
                <span
                  v-if="habit.preferredTime"
                  class="inline-flex items-center gap-1 rounded-full bg-[var(--accent-primary-soft)] px-2.5 py-0.5 text-xs font-medium tabular-nums text-[var(--accent-primary)]"
                  title="Auto-listed in Gentle Schedule"
                >
                  <Clock class="h-3 w-3" />
                  <span>{{ habit.preferredTime }} · {{ habit.durationMinutes ?? 30 }}m</span>
                </span>
              </div>
              <h3 class="font-display text-lg font-medium text-[var(--text-primary)]">
                {{ habit.title }}
              </h3>
            </div>
            <div class="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Edit habit"
                @click="openEditHabit(habit)"
              >
                <Pencil class="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                title="Archive habit"
                aria-label="Archive habit"
                @click="habitsStore.toggleArchiveHabit(habit.id)"
              >
                <Archive class="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--val-terracotta)] cursor-pointer"
                aria-label="Delete habit"
                @click="handleDeleteHabit(habit)"
              >
                <Trash2 class="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div class="mt-3 space-y-1.5 text-sm">
            <div class="rounded-xl bg-[var(--bg-canvas)]/70 px-3 py-2">
              <span class="text-xs font-medium text-[var(--text-muted)]">Full target: </span>
              <span class="text-[var(--text-primary)]">{{ habit.fullTarget }}</span>
            </div>
            <div class="rounded-xl bg-[var(--accent-primary-soft)]/45 px-3 py-2">
              <span class="text-xs font-medium text-[var(--accent-primary)]">Minimum Viable Day: </span>
              <span class="text-[var(--text-secondary)]">{{ habit.mvdLabel }}</span>
            </div>
          </div>

          <div
            v-if="habit.goalId && goalsStore.getGoalById(habit.goalId)"
            class="mt-3 text-xs text-[var(--text-muted)]"
          >
            Supports goal:
            <span class="text-[var(--text-secondary)]">{{ goalsStore.getGoalById(habit.goalId)?.title }}</span>
          </div>
        </UiCard>
      </div>

      <UiEmptyState
        v-else
        :icon="Repeat"
        title="No habits yet"
        description="Add a gentle repeatable rhythm with a Minimum Viable Day fallback."
      >
        <template #action>
          <UiButton @click="openAddHabit">
            <Plus class="h-4 w-4" />
            <span>Create Habit</span>
          </UiButton>
        </template>
      </UiEmptyState>

      <!-- Archived habits -->
      <div v-if="habitsStore.archivedHabits.length > 0" class="pt-3 space-y-2">
        <div class="text-xs font-medium text-[var(--text-muted)]">
          Archived Habits ({{ habitsStore.archivedHabits.length }})
        </div>
        <div class="grid gap-2 sm:grid-cols-2">
          <div
            v-for="habit in habitsStore.archivedHabits"
            :key="habit.id"
            class="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 px-4 py-2.5 opacity-75"
          >
            <span class="text-sm text-[var(--text-secondary)]">{{ habit.title }}</span>
            <UiButton variant="ghost" size="sm" @click="habitsStore.toggleArchiveHabit(habit.id)">
              <ArchiveRestore class="h-3.5 w-3.5" />
              <span>Restore</span>
            </UiButton>
          </div>
        </div>
      </div>
    </div>

    <!-- Habit Dialog -->
    <UiDialog
      :open="habitDialogOpen"
      :title="editingHabitId ? 'Edit Habit' : 'New Habit'"
      subtitle="Design for calm consistency — always pair a full target with a kind Minimum Viable Day."
      @close="habitDialogOpen = false"
    >
      <form id="habit-form" class="space-y-4" @submit.prevent="saveHabit">
        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Habit Name
          </label>
          <UiInput v-model="hTitle" placeholder="e.g., Morning Sunlight Walk" required />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Core Value
            </label>
            <UiSelect v-model="hValueId">
              <option value="">None</option>
              <option v-for="v in valuesStore.activeValues" :key="v.id" :value="v.id">
                {{ v.name }}
              </option>
            </UiSelect>
          </div>
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Linked Goal (optional)
            </label>
            <UiSelect v-model="hGoalId">
              <option value="">Standalone habit</option>
              <option v-for="g in goalsStore.goals" :key="g.id" :value="g.id">
                {{ g.title }}
              </option>
            </UiSelect>
          </div>
        </div>

        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Full Target
          </label>
          <UiInput v-model="hFullTarget" placeholder="e.g., 35-minute brisk walk at the park" required />
        </div>

        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Minimum Viable Day (MVD) Fallback
          </label>
          <UiInput v-model="hMvdLabel" placeholder="e.g., 10-minute stroll around the garden" required />
        </div>

        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Frequency
          </label>
          <UiSelect v-model="hFrequency">
            <option value="daily">Daily</option>
            <option value="weekdays">Weekdays (Mon–Fri)</option>
            <option value="weekends">Weekends (Sat–Sun)</option>
            <option value="custom">Custom Days</option>
          </UiSelect>

          <div v-if="hFrequency === 'custom'" class="mt-2.5 flex flex-wrap gap-1.5">
            <button
              v-for="d in allWeekdays"
              :key="d"
              type="button"
              :class="[
                'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                hCustomDays.includes(d)
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]',
              ]"
              @click="toggleCustomDay(d)"
            >
              {{ getShortWeekdayLabel(d) }}
            </button>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Preferred Time (optional)
            </label>
            <UiSelect v-model="hPreferredTime">
              <option value="">Flexible (not timed)</option>
              <option v-for="slot in timeSlots" :key="slot" :value="slot">
                {{ slot }}
              </option>
            </UiSelect>
          </div>
          <div v-if="hPreferredTime">
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Duration in Gentle Schedule
            </label>
            <UiSelect v-model="hDurationMinutes">
              <option v-for="d in durationOptions" :key="d.value" :value="d.value">
                {{ d.label }}
              </option>
            </UiSelect>
          </div>
        </div>
      </form>

      <template #footer>
        <UiButton variant="ghost" @click="habitDialogOpen = false">Cancel</UiButton>
        <UiButton type="submit" form="habit-form">
          {{ editingHabitId ? 'Save Changes' : 'Create Habit' }}
        </UiButton>
      </template>
    </UiDialog>
  </div>
</template>
