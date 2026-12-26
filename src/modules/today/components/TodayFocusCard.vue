<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import {
  Check,
  CircleDot,
  Plus,
  ArrowRight,
  Trash2,
  Pencil,
  Sparkles,
  Pin,
  PinOff,
  CalendarArrowUp,
  Repeat,
} from 'lucide-vue-next'
import type { ActionBucket, ActionItem, Habit, ISODate } from '@/types/domain'
import { useHabitsStore } from '@/modules/habits/habitsStore'
import { useValuesStore } from '@/modules/values/valuesStore'
import { useAppStore } from '@/stores/appStore'
import { useToast } from '@/composables/useToast'
import { formatShortDate } from '@/lib/dates'
import { getValueColorTokens } from '@/lib/colors'
import UiCard from '@/components/ui/UiCard.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import ValueDot from '@/components/ValueDot.vue'

const props = defineProps<{
  date: ISODate
}>()

const habitsStore = useHabitsStore()
const valuesStore = useValuesStore()
const appStore = useAppStore()
const { showToast } = useToast()

const allDateActions = computed(() =>
  habitsStore.getActionsForDate(props.date, appStore.currentToday)
)

const pinnedActions = computed(() =>
  allDateActions.value.filter((a) => a.pinnedToday)
)

const otherActions = computed(() =>
  allDateActions.value.filter((a) => !a.pinnedToday)
)

const flexibleCustomHabits = computed<Habit[]>(() =>
  habitsStore
    .getHabitsForDate(props.date)
    .filter((h) => h.frequency === 'custom' && !h.preferredTime)
)

function getHabitColor(valueId?: string) {
  return getValueColorTokens(valuesStore.getValueById(valueId)?.color)
}

const activePinnedCount = computed(
  () => pinnedActions.value.filter((a) => !a.completed).length
)

const isAdding = ref(false)
const newTitle = ref('')
const newValueId = ref('')
const newPinned = ref(true)

const editingId = ref<string | null>(null)
const editTitle = ref('')
const editValueId = ref('')
const editBucket = ref<ActionBucket>('today')

function openAdd() {
  newPinned.value = activePinnedCount.value < 3
  isAdding.value = true
}

function handleAdd() {
  if (!newTitle.value.trim()) return
  const shouldPin = newPinned.value && activePinnedCount.value < 3
  habitsStore.addAction({
    title: newTitle.value,
    bucket: 'today',
    pinnedToday: shouldPin,
    priority: shouldPin ? 'high' : 'medium',
    valueId: newValueId.value || undefined,
    createdAt: props.date,
  })
  newTitle.value = ''
  newValueId.value = ''
  isAdding.value = false
  showToast(shouldPin ? 'Pinned to Today’s Top Focus' : 'Added to Today’s Actions')
}

function handleTogglePin(action: ActionItem) {
  const result = habitsStore.togglePinAction(action.id)
  if (!result.ok) {
    showToast('You already have 3 Top Focus items pinned — keep today light.', 'info')
    return
  }
  showToast(result.pinned ? 'Pinned to Top Focus' : 'Unpinned from Top Focus', 'info')
}

function startEdit(action: ActionItem) {
  editingId.value = action.id
  editTitle.value = action.title
  editValueId.value = action.valueId ?? ''
  editBucket.value = action.bucket
}

function saveEdit(id: string) {
  if (!editTitle.value.trim()) return
  habitsStore.updateAction(id, {
    title: editTitle.value,
    valueId: editValueId.value || undefined,
    bucket: editBucket.value,
  })
  editingId.value = null
  showToast(
    editBucket.value === 'today'
      ? 'Action updated'
      : `Moved to ${editBucket.value === 'week' ? 'This Week' : 'Someday'}`
  )
}

function deferToWeek(action: ActionItem) {
  habitsStore.updateAction(action.id, { bucket: 'week' })
  showToast('Moved gently to This Week', 'info')
}

function handleDelete(id: string) {
  habitsStore.deleteAction(id)
  showToast('Action removed', 'info')
}
</script>

<template>
  <UiCard>
    <div class="flex items-center justify-between gap-3 mb-4">
      <div>
        <h2 class="flex items-center gap-2 text-base font-semibold text-foreground">
          <Sparkles class="size-4 text-primary" />
          <span>Today’s Focus & Actions</span>
        </h2>
        <p class="mt-0.5 text-xs text-muted-foreground">
          Pin up to 3 actions as today’s top focus. Checking off updates everywhere.
        </p>
      </div>
      <div class="flex items-center gap-1.5">
        <UiButton
          v-if="!isAdding"
          variant="secondary"
          size="sm"
          @click="openAdd"
        >
          <Plus class="h-3.5 w-3.5" />
          <span>Add</span>
        </UiButton>
        <RouterLink
          to="/actions"
          class="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <span>All</span>
          <ArrowRight class="h-3 w-3" />
        </RouterLink>
      </div>
    </div>

    <div v-if="allDateActions.length > 0 || flexibleCustomHabits.length > 0" class="space-y-4">
      <!-- Pinned Top Focus (up to 3) -->
      <div v-if="pinnedActions.length > 0" class="space-y-2">
        <div class="flex items-center justify-between text-xs">
          <span class="font-semibold uppercase tracking-wider text-primary">
            Top Focus
          </span>
          <span class="tabular-nums text-muted-foreground">
            {{ activePinnedCount }} / 3 pinned
          </span>
        </div>

        <ul class="space-y-2">
          <li
            v-for="action in pinnedActions"
            :key="action.id"
            class="group rounded-xl border border-primary/25 bg-primary/6 px-3.5 py-2.5 transition-colors hover:border-primary/45"
          >
            <div v-if="editingId === action.id" class="space-y-2.5">
              <UiInput
                v-model="editTitle"
                placeholder="Action title…"
                @keyup.enter="saveEdit(action.id)"
              />
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-2">
                  <UiSelect v-model="editBucket" class="w-36">
                    <option value="today">Today</option>
                    <option value="week">This Week</option>
                    <option value="someday">Someday</option>
                  </UiSelect>
                  <UiSelect v-model="editValueId" class="w-40">
                    <option value="">No Core Value</option>
                    <option v-for="v in valuesStore.activeValues" :key="v.id" :value="v.id">
                      {{ v.name }}
                    </option>
                  </UiSelect>
                </div>
                <div class="flex items-center gap-1.5">
                  <UiButton variant="ghost" size="sm" @click="editingId = null">Cancel</UiButton>
                  <UiButton size="sm" @click="saveEdit(action.id)">Save</UiButton>
                </div>
              </div>
            </div>

            <div v-else class="flex items-start gap-3">
              <button
                type="button"
                :aria-label="action.completed ? 'Mark action incomplete' : 'Mark action complete'"
                :class="[
                  'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer',
                  action.completed
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-primary/60 bg-card hover:border-primary',
                ]"
                @click="habitsStore.toggleAction(action.id, date)"
              >
                <Check v-if="action.completed" class="h-3 w-3 stroke-[2.5]" />
              </button>

              <div class="min-w-0 flex-1">
                <div
                  :class="[
                    'text-sm font-medium leading-snug',
                    action.completed ? 'line-through text-muted-foreground' : 'text-foreground',
                  ]"
                >
                  {{ action.title }}
                </div>
                <div class="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <ValueDot v-if="action.valueId" :value-id="action.valueId" show-label />
                  <span v-if="action.dueDate" class="text-xs tabular-nums">
                    Target: {{ formatShortDate(action.dueDate) }}
                  </span>
                </div>
              </div>

              <div class="flex items-center gap-0.5">
                <button
                  type="button"
                  class="rounded-lg p-1.5 text-primary hover:bg-card/80 cursor-pointer"
                  title="Unpin from Top Focus"
                  aria-label="Unpin from Top Focus"
                  @click="handleTogglePin(action)"
                >
                  <PinOff class="h-3.5 w-3.5" />
                </button>
                <button
                  v-if="!action.completed"
                  type="button"
                  class="rounded-lg p-1.5 text-muted-foreground opacity-100 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-card/80 hover:text-foreground cursor-pointer"
                  title="Move to This Week"
                  aria-label="Move to This Week"
                  @click="deferToWeek(action)"
                >
                  <CalendarArrowUp class="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  class="rounded-lg p-1.5 text-muted-foreground opacity-100 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-card/80 hover:text-foreground cursor-pointer"
                  title="Edit action"
                  aria-label="Edit action"
                  @click="startEdit(action)"
                >
                  <Pencil class="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  class="rounded-lg p-1.5 text-muted-foreground opacity-100 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-card/80 hover:text-[var(--val-terracotta)] cursor-pointer"
                  aria-label="Delete action"
                  @click="handleDelete(action.id)"
                >
                  <Trash2 class="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </li>
        </ul>
      </div>

      <!-- Remaining Today's Actions -->
      <div v-if="otherActions.length > 0" class="space-y-2">
        <div
          v-if="pinnedActions.length > 0"
          class="text-xs font-medium uppercase tracking-wider text-muted-foreground pt-1"
        >
          Other Today’s Actions
        </div>

        <ul class="space-y-2">
          <li
            v-for="action in otherActions"
            :key="action.id"
            class="group rounded-xl border border-border/80 bg-background/60 px-3.5 py-2.5 transition-colors hover:border-input"
          >
            <div v-if="editingId === action.id" class="space-y-2.5">
              <UiInput
                v-model="editTitle"
                placeholder="Action title…"
                @keyup.enter="saveEdit(action.id)"
              />
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-2">
                  <UiSelect v-model="editBucket" class="w-36">
                    <option value="today">Today</option>
                    <option value="week">This Week</option>
                    <option value="someday">Someday</option>
                  </UiSelect>
                  <UiSelect v-model="editValueId" class="w-40">
                    <option value="">No Core Value</option>
                    <option v-for="v in valuesStore.activeValues" :key="v.id" :value="v.id">
                      {{ v.name }}
                    </option>
                  </UiSelect>
                </div>
                <div class="flex items-center gap-1.5">
                  <UiButton variant="ghost" size="sm" @click="editingId = null">Cancel</UiButton>
                  <UiButton size="sm" @click="saveEdit(action.id)">Save</UiButton>
                </div>
              </div>
            </div>

            <div v-else class="flex items-start gap-3">
              <button
                type="button"
                :aria-label="action.completed ? 'Mark action incomplete' : 'Mark action complete'"
                :class="[
                  'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer',
                  action.completed
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-input hover:border-primary',
                ]"
                @click="habitsStore.toggleAction(action.id, date)"
              >
                <Check v-if="action.completed" class="h-3 w-3 stroke-[2.5]" />
              </button>

              <div class="min-w-0 flex-1">
                <div
                  :class="[
                    'text-sm leading-snug',
                    action.completed ? 'line-through text-muted-foreground' : 'text-foreground',
                  ]"
                >
                  {{ action.title }}
                </div>
                <div class="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <ValueDot v-if="action.valueId" :value-id="action.valueId" show-label />
                  <span v-if="action.dueDate" class="text-xs tabular-nums">
                    Target: {{ formatShortDate(action.dueDate) }}
                  </span>
                </div>
              </div>

              <div
                class="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
              >
                <button
                  v-if="!action.completed"
                  type="button"
                  class="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-primary cursor-pointer"
                  title="Pin to Top Focus (up to 3)"
                  aria-label="Pin to Top Focus"
                  @click="handleTogglePin(action)"
                >
                  <Pin class="h-3.5 w-3.5" />
                </button>
                <button
                  v-if="!action.completed"
                  type="button"
                  class="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
                  title="Move to This Week"
                  aria-label="Move to This Week"
                  @click="deferToWeek(action)"
                >
                  <CalendarArrowUp class="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  class="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
                  title="Edit action"
                  aria-label="Edit action"
                  @click="startEdit(action)"
                >
                  <Pencil class="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  class="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-[var(--val-terracotta)] cursor-pointer"
                  aria-label="Delete action"
                  @click="handleDelete(action.id)"
                >
                  <Trash2 class="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </li>
        </ul>
      </div>

      <!-- Flexible Custom-Day Habits scheduled for this day -->
      <div v-if="flexibleCustomHabits.length > 0" class="space-y-2">
        <div
          v-if="allDateActions.length > 0"
          class="text-xs font-medium uppercase tracking-wider text-muted-foreground pt-1"
        >
          Today’s Flexible Habits
        </div>

        <ul class="space-y-2">
          <li
            v-for="habit in flexibleCustomHabits"
            :key="habit.id"
            class="flex items-start gap-3 rounded-xl border border-border/80 bg-background/60 px-3.5 py-2.5 transition-colors hover:border-input"
          >
            <button
              type="button"
              :aria-label="`Cycle status for ${habit.title}`"
              :title="
                habitsStore.getHabitStatus(habit.id, date) === 'completed'
                  ? 'Done (click to switch to MVD)'
                  : habitsStore.getHabitStatus(habit.id, date) === 'mvd'
                    ? 'MVD (click to clear)'
                    : 'Mark habit done'
              "
              class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer"
              :style="
                habitsStore.getHabitStatus(habit.id, date) === 'completed'
                  ? {
                      backgroundColor: getHabitColor(habit.valueId).varName,
                      borderColor: getHabitColor(habit.valueId).varName,
                      color: '#FFFFFF',
                    }
                  : habitsStore.getHabitStatus(habit.id, date) === 'mvd'
                    ? {
                        borderColor: getHabitColor(habit.valueId).varName,
                        borderStyle: 'dashed',
                        color: getHabitColor(habit.valueId).varName,
                      }
                    : { borderColor: getHabitColor(habit.valueId).varName }
              "
              @click="habitsStore.cycleHabitStatus(habit.id, date, 'forward')"
            >
              <Check
                v-if="habitsStore.getHabitStatus(habit.id, date) === 'completed'"
                class="h-3 w-3 stroke-[2.5]"
              />
              <CircleDot
                v-else-if="habitsStore.getHabitStatus(habit.id, date) === 'mvd'"
                class="h-3 w-3"
              />
            </button>

            <div class="min-w-0 flex-1">
              <div
                :class="[
                  'text-sm leading-snug',
                  habitsStore.getHabitStatus(habit.id, date) === 'completed'
                    ? 'line-through text-muted-foreground'
                    : 'text-foreground',
                ]"
              >
                {{ habit.title }}
              </div>
              <div class="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span class="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[11px]">
                  <Repeat class="h-2.5 w-2.5" />
                  <span>Flexible Habit</span>
                </span>
                <span
                  v-if="habitsStore.getHabitStatus(habit.id, date) === 'mvd'"
                  class="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary"
                >
                  MVD
                </span>
                <ValueDot v-if="habit.valueId" :value-id="habit.valueId" show-label />
              </div>
            </div>
          </li>
        </ul>
      </div>
    </div>

    <div
      v-else-if="!isAdding"
      class="rounded-xl border border-dashed border-input bg-secondary/35 px-4 py-6 text-center"
    >
      <p class="text-sm text-muted-foreground">
        Your Today list is clear. Add an action or enjoy the breathing room.
      </p>
      <UiButton variant="secondary" size="sm" class="mt-3" @click="openAdd">
        <Plus class="h-3.5 w-3.5" />
        <span>Add Action</span>
      </UiButton>
    </div>

    <!-- Inline Add Form -->
    <form
      v-if="isAdding"
      class="mt-3 rounded-xl border border-border bg-secondary/40 p-3.5 space-y-2.5"
      @submit.prevent="handleAdd"
    >
      <UiInput v-model="newTitle" placeholder="What deserves calm attention today?" required />
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-3">
          <UiSelect v-model="newValueId" class="w-44">
            <option value="">Core Value (optional)</option>
            <option v-for="v in valuesStore.activeValues" :key="v.id" :value="v.id">
              {{ v.name }}
            </option>
          </UiSelect>
          <label
            v-if="activePinnedCount < 3"
            class="inline-flex items-center gap-1.5 text-xs text-foreground cursor-pointer"
          >
            <input
              v-model="newPinned"
              type="checkbox"
              class="accent-primary h-3.5 w-3.5 cursor-pointer"
            />
            <span>Pin as Top Focus</span>
          </label>
        </div>
        <div class="flex items-center gap-2">
          <UiButton variant="ghost" size="sm" @click="isAdding = false">Cancel</UiButton>
          <UiButton type="submit" size="sm">Add</UiButton>
        </div>
      </div>
    </form>
  </UiCard>
</template>
