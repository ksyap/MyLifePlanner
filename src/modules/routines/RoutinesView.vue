<script setup lang="ts">
import { ref } from 'vue'
import {
  Plus,
  Pencil,
  Trash2,
  Archive,
  ArchiveRestore,
  Clock,
} from 'lucide-vue-next'
import type { HabitFrequency, Routine, WeekdayNumber } from '@/types/domain'
import { useRoutinesStore } from '@/modules/routines/routinesStore'
import { useValuesStore } from '@/modules/values/valuesStore'
import { useAppStore } from '@/stores/appStore'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { addMinutesToTime, getDailyTimeSlots, getShortWeekdayLabel } from '@/lib/dates'
import UiCard from '@/components/ui/UiCard.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiTextarea from '@/components/ui/UiTextarea.vue'
import UiEmptyState from '@/components/ui/UiEmptyState.vue'
import ValueDot from '@/components/ValueDot.vue'

const routinesStore = useRoutinesStore()
const valuesStore = useValuesStore()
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
  { value: '150', label: '2.5 hours' },
  { value: '180', label: '3 hours' },
]

function formatFrequency(routine: Routine): string {
  if (routine.frequency === 'daily') return 'Every day'
  if (routine.frequency === 'weekdays') return 'Weekdays (Mon–Fri)'
  if (routine.frequency === 'weekends') return 'Weekends (Sat–Sun)'
  const days = (routine.customDays ?? []).map(getShortWeekdayLabel).join(', ')
  return days || 'Custom days'
}

const dialogOpen = ref(false)
const editingId = ref<string | null>(null)
const formTitle = ref('')
const formStartTime = ref('08:00')
const formDuration = ref('30')
const formFrequency = ref<HabitFrequency>('daily')
const formCustomDays = ref<WeekdayNumber[]>([1, 2, 3, 4, 5])
const formValueId = ref('')
const formNotes = ref('')

function openAddRoutine() {
  editingId.value = null
  formTitle.value = ''
  formStartTime.value = '08:00'
  formDuration.value = '30'
  formFrequency.value = 'daily'
  formCustomDays.value = [1, 2, 3, 4, 5]
  formValueId.value = ''
  formNotes.value = ''
  dialogOpen.value = true
}

function openEditRoutine(routine: Routine) {
  editingId.value = routine.id
  formTitle.value = routine.title
  formStartTime.value = routine.startTime
  formDuration.value = String(routine.durationMinutes ?? 30)
  formFrequency.value = routine.frequency
  formCustomDays.value = routine.customDays ? [...routine.customDays] : [1, 2, 3, 4, 5]
  formValueId.value = routine.valueId ?? ''
  formNotes.value = routine.notes ?? ''
  dialogOpen.value = true
}

function toggleCustomDay(day: WeekdayNumber) {
  if (formCustomDays.value.includes(day)) {
    if (formCustomDays.value.length > 1) {
      formCustomDays.value = formCustomDays.value.filter((d) => d !== day)
    }
  } else {
    formCustomDays.value = [...formCustomDays.value, day].sort((a, b) => a - b)
  }
}

function saveRoutine() {
  if (!formTitle.value.trim()) return
  const payload = {
    title: formTitle.value,
    startTime: formStartTime.value,
    durationMinutes: Number(formDuration.value) || 30,
    frequency: formFrequency.value,
    customDays: formFrequency.value === 'custom' ? formCustomDays.value : undefined,
    valueId: formValueId.value,
    notes: formNotes.value,
  }
  if (editingId.value) {
    routinesStore.updateRoutine(editingId.value, payload)
    showToast('Routine updated')
  } else {
    routinesStore.addRoutine({ ...payload, createdAt: appStore.currentToday })
    showToast('Routine added to your Gentle Schedule')
  }
  dialogOpen.value = false
}

async function handleDeleteRoutine(routine: Routine) {
  const ok = await confirm({
    title: `Delete "${routine.title}"?`,
    description: 'This removes the routine from your daily Gentle Schedule.',
    confirmLabel: 'Delete Routine',
    tone: 'caution',
  })
  if (!ok) return
  routinesStore.deleteRoutine(routine.id)
  showToast('Routine deleted', 'info')
}
</script>

<template>
  <div class="space-y-6">
    <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div class="text-xs font-medium uppercase tracking-[0.1em] text-[var(--accent-primary)]">
          Direction · Daily Anchors
        </div>
        <h1 class="mt-1 font-display text-3xl font-normal text-[var(--text-primary)]">
          Routines
        </h1>
        <p class="mt-1 text-sm text-[var(--text-muted)]">
          Recurring daily anchors like waking up or cooking lunch. They appear automatically on your Gentle Schedule without cluttering your Habits tracker.
        </p>
      </div>

      <UiButton @click="openAddRoutine">
        <Plus class="h-4 w-4" />
        <span>New Routine</span>
      </UiButton>
    </header>

    <div v-if="routinesStore.activeRoutines.length > 0" class="grid gap-4 md:grid-cols-2">
      <UiCard v-for="routine in routinesStore.activeRoutines" :key="routine.id">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2 mb-1.5">
              <span
                class="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-medium tabular-nums text-[var(--accent-primary)]"
              >
                <Clock class="h-3 w-3" />
                <span>
                  {{ routine.startTime }}–{{ addMinutesToTime(routine.startTime, routine.durationMinutes) }}
                </span>
              </span>
              <span class="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs text-[var(--text-muted)]">
                {{ formatFrequency(routine) }}
              </span>
              <ValueDot v-if="routine.valueId" :value-id="routine.valueId" show-label pill />
            </div>

            <h2 class="font-display text-xl font-medium text-[var(--text-primary)]">
              {{ routine.title }}
            </h2>

            <p v-if="routine.notes" class="mt-1.5 text-sm text-[var(--text-secondary)]">
              {{ routine.notes }}
            </p>
          </div>

          <div class="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
              aria-label="Edit routine"
              @click="openEditRoutine(routine)"
            >
              <Pencil class="h-4 w-4" />
            </button>
            <button
              type="button"
              class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
              title="Archive routine"
              aria-label="Archive routine"
              @click="routinesStore.toggleArchive(routine.id)"
            >
              <Archive class="h-4 w-4" />
            </button>
            <button
              type="button"
              class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--val-terracotta)] cursor-pointer"
              aria-label="Delete routine"
              @click="handleDeleteRoutine(routine)"
            >
              <Trash2 class="h-4 w-4" />
            </button>
          </div>
        </div>
      </UiCard>
    </div>

    <UiEmptyState
      v-else
      :icon="Clock"
      title="No daily routines yet"
      description="Add gentle time anchors like Wake up at 08:00 or Cook lunch at 11:00 to shape your Gentle Schedule."
    >
      <template #action>
        <UiButton @click="openAddRoutine">
          <Plus class="h-4 w-4" />
          <span>New Routine</span>
        </UiButton>
      </template>
    </UiEmptyState>

    <div v-if="routinesStore.archivedRoutines.length > 0" class="pt-2 space-y-2">
      <div class="text-xs font-medium text-[var(--text-muted)]">
        Archived Routines ({{ routinesStore.archivedRoutines.length }})
      </div>
      <div class="grid gap-3 md:grid-cols-2">
        <UiCard v-for="routine in routinesStore.archivedRoutines" :key="routine.id" class="opacity-75">
          <div class="flex items-center justify-between gap-2">
            <div>
              <div class="text-sm font-medium text-[var(--text-primary)]">{{ routine.title }}</div>
              <div class="text-xs text-[var(--text-muted)] tabular-nums">
                {{ routine.startTime }} · {{ formatFrequency(routine) }}
              </div>
            </div>
            <UiButton variant="secondary" size="sm" @click="routinesStore.toggleArchive(routine.id)">
              <ArchiveRestore class="h-3.5 w-3.5" />
              <span>Restore</span>
            </UiButton>
          </div>
        </UiCard>
      </div>
    </div>

    <!-- Routine Dialog -->
    <UiDialog
      :open="dialogOpen"
      :title="editingId ? 'Edit Routine' : 'New Routine'"
      subtitle="Routines appear automatically on your Gentle Schedule on their selected days."
      @close="dialogOpen = false"
    >
      <form id="routine-form" class="space-y-4" @submit.prevent="saveRoutine">
        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Routine Name
          </label>
          <UiInput v-model="formTitle" placeholder="e.g., Wake up, Cook lunch" required />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Time
            </label>
            <UiSelect v-model="formStartTime">
              <option v-for="slot in timeSlots" :key="slot" :value="slot">
                {{ slot }}
              </option>
            </UiSelect>
          </div>
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Duration
            </label>
            <UiSelect v-model="formDuration">
              <option v-for="d in durationOptions" :key="d.value" :value="d.value">
                {{ d.label }}
              </option>
            </UiSelect>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Repeat
            </label>
            <UiSelect v-model="formFrequency">
              <option value="daily">Every day</option>
              <option value="weekdays">Weekdays (Mon–Fri)</option>
              <option value="weekends">Weekends (Sat–Sun)</option>
              <option value="custom">Custom days</option>
            </UiSelect>
          </div>
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Core Value (optional colour)
            </label>
            <UiSelect v-model="formValueId">
              <option value="">Default Pine</option>
              <option v-for="v in valuesStore.activeValues" :key="v.id" :value="v.id">
                {{ v.name }}
              </option>
            </UiSelect>
          </div>
        </div>

        <div v-if="formFrequency === 'custom'">
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Active Days
          </label>
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="day in allWeekdays"
              :key="day"
              type="button"
              :class="[
                'rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer',
                formCustomDays.includes(day)
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)]',
              ]"
              @click="toggleCustomDay(day)"
            >
              {{ getShortWeekdayLabel(day) }}
            </button>
          </div>
        </div>

        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Notes (optional)
          </label>
          <UiTextarea v-model="formNotes" :rows="2" placeholder="Any gentle reminder…" />
        </div>
      </form>

      <template #footer>
        <UiButton variant="ghost" @click="dialogOpen = false">Cancel</UiButton>
        <UiButton type="submit" form="routine-form">
          {{ editingId ? 'Save Changes' : 'Add Routine' }}
        </UiButton>
      </template>
    </UiDialog>
  </div>
</template>
