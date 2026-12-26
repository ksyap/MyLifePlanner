<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  Plus,
  Pencil,
  Trash2,
  Check,
  ListTodo,
} from 'lucide-vue-next'
import type {
  ActionBucket,
  ActionItem,
} from '@/types/domain'
import { useHabitsStore } from '@/modules/habits/habitsStore'
import { useValuesStore } from '@/modules/values/valuesStore'
import { useGoalsStore } from '@/modules/goals/goalsStore'
import { useAppStore } from '@/stores/appStore'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { formatShortDate } from '@/lib/dates'
import UiCard from '@/components/ui/UiCard.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiTextarea from '@/components/ui/UiTextarea.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import ValueDot from '@/components/ValueDot.vue'

const habitsStore = useHabitsStore()
const valuesStore = useValuesStore()
const goalsStore = useGoalsStore()
const appStore = useAppStore()
const { showToast } = useToast()
const { confirm } = useConfirm()

const showCompleted = ref(false)
const actionDialogOpen = ref(false)
const editingActionId = ref<string | null>(null)
const aTitle = ref('')
const aNotes = ref('')
const aBucket = ref<ActionBucket>('today')
const aDueDate = ref('')
const aValueId = ref('')
const aGoalId = ref('')

const bucketGroups: { key: ActionBucket; label: string; hint: string }[] = [
  { key: 'today', label: 'Today', hint: 'Shows directly on your Today screen' },
  { key: 'week', label: 'This Week', hint: 'Shows inside your Weekly Plan' },
  { key: 'someday', label: 'Someday', hint: 'Parked peacefully without pressure' },
]

function getActiveByBucket(bucket: ActionBucket): ActionItem[] {
  return habitsStore.getActionsByBucket(bucket).filter((a) => !a.completed)
}

const completedActions = computed(() =>
  habitsStore.actions
    .filter((a) => a.completed)
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
)

function openAddAction(defaultBucket: ActionBucket = 'today') {
  editingActionId.value = null
  aTitle.value = ''
  aNotes.value = ''
  aBucket.value = defaultBucket
  aDueDate.value = ''
  aValueId.value = ''
  aGoalId.value = ''
  actionDialogOpen.value = true
}

function openEditAction(action: ActionItem) {
  editingActionId.value = action.id
  aTitle.value = action.title
  aNotes.value = action.notes ?? ''
  aBucket.value = action.bucket
  aDueDate.value = action.dueDate ?? ''
  aValueId.value = action.valueId ?? ''
  aGoalId.value = action.goalId ?? ''
  actionDialogOpen.value = true
}

function saveAction() {
  if (!aTitle.value.trim()) return
  const payload = {
    title: aTitle.value,
    notes: aNotes.value,
    bucket: aBucket.value,
    dueDate: aDueDate.value,
    valueId: aValueId.value,
    goalId: aGoalId.value,
  }
  if (editingActionId.value) {
    habitsStore.updateAction(editingActionId.value, payload)
    showToast('Action updated')
  } else {
    habitsStore.addAction({ ...payload, createdAt: appStore.currentToday })
    showToast('Action added')
  }
  actionDialogOpen.value = false
}

async function handleDeleteAction(action: ActionItem) {
  const ok = await confirm({
    title: `Delete "${action.title}"?`,
    description: 'This removes the task from your action list.',
    confirmLabel: 'Delete Action',
    tone: 'caution',
  })
  if (!ok) return
  habitsStore.deleteAction(action.id)
  showToast('Action deleted', 'info')
}
</script>

<template>
  <div class="space-y-6">
    <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div class="text-xs font-medium uppercase tracking-[0.1em] text-[var(--accent-primary)]">
          Direction · One-off Tasks
        </div>
        <h1 class="mt-1 font-display text-3xl font-normal text-[var(--text-primary)]">
          Actions
        </h1>
        <p class="mt-1 text-sm text-[var(--text-muted)]">
          Organize one-off errands peacefully across Today, This Week, and Someday.
        </p>
      </div>

      <UiButton @click="openAddAction('today')">
        <Plus class="h-4 w-4" />
        <span>New Action</span>
      </UiButton>
    </header>

    <div class="grid gap-5 lg:grid-cols-3">
      <UiCard v-for="bucket in bucketGroups" :key="bucket.key" class="flex flex-col">
        <div class="flex items-start justify-between gap-2 mb-3">
          <div>
            <h3 class="font-display text-lg font-medium text-[var(--text-primary)]">
              {{ bucket.label }}
            </h3>
            <p class="text-xs text-[var(--text-muted)]">{{ bucket.hint }}</p>
          </div>
          <UiButton variant="secondary" size="icon" aria-label="Add action" @click="openAddAction(bucket.key)">
            <Plus class="h-4 w-4" />
          </UiButton>
        </div>

        <ul v-if="getActiveByBucket(bucket.key).length > 0" class="space-y-2.5 flex-1">
          <li
            v-for="action in getActiveByBucket(bucket.key)"
            :key="action.id"
            class="group rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/65 p-3 transition-colors hover:border-[var(--border-strong)]"
          >
            <div class="flex items-start gap-2.5">
              <button
                type="button"
                :class="[
                  'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer',
                  action.completed
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                    : 'border-[var(--border-strong)] hover:border-[var(--accent-primary)]',
                ]"
                @click="habitsStore.toggleAction(action.id, appStore.currentToday)"
              >
                <Check v-if="action.completed" class="h-3 w-3 stroke-[2.5]" />
              </button>

              <div class="min-w-0 flex-1">
                <div
                  :class="[
                    'text-sm leading-snug',
                    action.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]',
                  ]"
                >
                  {{ action.title }}
                </div>
                <div class="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-muted)]">
                  <ValueDot v-if="action.valueId" :value-id="action.valueId" show-label />
                  <span v-if="action.dueDate" class="tabular-nums">
                    {{ formatShortDate(action.dueDate) }}
                  </span>
                </div>
              </div>

              <div class="flex items-center gap-0.5">
                <button
                  type="button"
                  class="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                  aria-label="Edit action"
                  @click="openEditAction(action)"
                >
                  <Pencil class="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  class="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--val-terracotta)] cursor-pointer"
                  aria-label="Delete action"
                  @click="handleDeleteAction(action)"
                >
                  <Trash2 class="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </li>
        </ul>

        <div
          v-else
          class="flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] py-8 px-3 text-center text-xs text-[var(--text-muted)]"
        >
          <ListTodo class="h-4 w-4 mb-1.5 opacity-60" />
          <span>Nothing in {{ bucket.label }}</span>
        </div>
      </UiCard>
    </div>

    <!-- Completed Actions Section -->
    <div v-if="completedActions.length > 0" class="pt-2">
      <button
        type="button"
        class="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
        @click="showCompleted = !showCompleted"
      >
        {{ showCompleted ? 'Hide' : 'Show' }} completed ({{ completedActions.length }})
      </button>

      <div v-if="showCompleted" class="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        <UiCard
          v-for="action in completedActions"
          :key="action.id"
          class="opacity-75"
        >
          <div class="flex items-start gap-2.5">
            <button
              type="button"
              class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] transition-colors cursor-pointer"
              aria-label="Mark action incomplete"
              @click="habitsStore.toggleAction(action.id, appStore.currentToday)"
            >
              <Check class="h-3 w-3 stroke-[2.5]" />
            </button>

            <div class="min-w-0 flex-1">
              <div class="text-sm leading-snug line-through text-[var(--text-muted)]">
                {{ action.title }}
              </div>
              <div class="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <ValueDot v-if="action.valueId" :value-id="action.valueId" show-label />
                <span v-if="action.completedAt" class="tabular-nums">
                  Done {{ formatShortDate(action.completedAt) }}
                </span>
              </div>
            </div>

            <button
              type="button"
              class="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--val-terracotta)] cursor-pointer"
              aria-label="Delete action"
              @click="handleDeleteAction(action)"
            >
              <Trash2 class="h-3.5 w-3.5" />
            </button>
          </div>
        </UiCard>
      </div>
    </div>

    <!-- Action Dialog -->
    <UiDialog
      :open="actionDialogOpen"
      :title="editingActionId ? 'Edit Action' : 'New Action'"
      subtitle="A specific one-off task. Move it between Today, This Week, or Someday anytime."
      @close="actionDialogOpen = false"
    >
      <form id="action-form" class="space-y-4" @submit.prevent="saveAction">
        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Action Title
          </label>
          <UiInput v-model="aTitle" placeholder="e.g., Book January health screening" required />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Bucket
            </label>
            <UiSelect v-model="aBucket">
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="someday">Someday</option>
            </UiSelect>
          </div>
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Optional Target Date
            </label>
            <UiInput v-model="aDueDate" type="date" />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Core Value (optional)
            </label>
            <UiSelect v-model="aValueId">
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
            <UiSelect v-model="aGoalId">
              <option value="">Standalone task</option>
              <option v-for="g in goalsStore.goals" :key="g.id" :value="g.id">
                {{ g.title }}
              </option>
            </UiSelect>
          </div>
        </div>

        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Notes (optional)
          </label>
          <UiTextarea v-model="aNotes" :rows="2" placeholder="Details or phone numbers…" />
        </div>
      </form>

      <template #footer>
        <UiButton variant="ghost" @click="actionDialogOpen = false">Cancel</UiButton>
        <UiButton type="submit" form="action-form">
          {{ editingActionId ? 'Save Changes' : 'Add Action' }}
        </UiButton>
      </template>
    </UiDialog>
  </div>
</template>
