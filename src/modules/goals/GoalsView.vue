<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  Plus,
  ChevronDown,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  Check,
  Pencil,
  Trash2,
  Target,
} from 'lucide-vue-next'
import type { Goal, GoalStatus, Milestone, Quarter } from '@/types/domain'
import { useGoalsStore } from '@/modules/goals/goalsStore'
import { useValuesStore } from '@/modules/values/valuesStore'
import { useAppStore } from '@/stores/appStore'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { getValueColorTokens } from '@/lib/colors'
import UiCard from '@/components/ui/UiCard.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiTextarea from '@/components/ui/UiTextarea.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiEmptyState from '@/components/ui/UiEmptyState.vue'
import ValueDot from '@/components/ValueDot.vue'

const goalsStore = useGoalsStore()
const valuesStore = useValuesStore()
const appStore = useAppStore()
const { showToast } = useToast()
const { confirm } = useConfirm()

const activeYear = computed(() => Number(appStore.currentToday.slice(0, 4)))
const filterYear = ref('')
const filterValueId = ref('')
const filterStatus = ref<'' | GoalStatus>('')
const expandedIds = ref<Set<string>>(new Set(goalsStore.goals.map((g) => g.id)))

const yearOptions = computed(() => {
  const set = new Set<number>([activeYear.value, activeYear.value + 1])
  for (const g of goalsStore.goals) {
    if (g.year) set.add(g.year)
  }
  return Array.from(set).sort((a, b) => a - b)
})

const filteredGoals = computed(() =>
  goalsStore.goals.filter((g) => {
    if (filterYear.value && String(g.year) !== filterYear.value) return false
    if (filterValueId.value && g.valueId !== filterValueId.value) return false
    if (filterStatus.value && g.status !== filterStatus.value) return false
    return true
  })
)

const quarters: Quarter[] = ['Q1', 'Q2', 'Q3', 'Q4']
const statuses: { value: GoalStatus; label: string }[] = [
  { value: 'planned', label: 'Planned' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'paused', label: 'Paused' },
]

function toggleExpand(id: string) {
  if (expandedIds.value.has(id)) expandedIds.value.delete(id)
  else expandedIds.value.add(id)
}

function moveGoal(id: string, direction: 'up' | 'down') {
  goalsStore.moveGoal(
    id,
    direction,
    filteredGoals.value.map((g) => g.id)
  )
}

function getGoalRank(id: string) {
  return goalsStore.goals.findIndex((g) => g.id === id) + 1
}

function getGoalAccent(goal: Goal) {
  const val = valuesStore.getValueById(goal.valueId)
  return getValueColorTokens(val?.color)
}

// Goal Dialog
const goalDialogOpen = ref(false)
const editingGoalId = ref<string | null>(null)
const formTitle = ref('')
const formDesc = ref('')
const formYear = ref<number>(new Date().getFullYear())
const formValueId = ref('')
const formStatus = ref<GoalStatus>('active')

function openAddGoal() {
  editingGoalId.value = null
  formTitle.value = ''
  formDesc.value = ''
  formYear.value = filterYear.value ? Number(filterYear.value) : activeYear.value
  formValueId.value = valuesStore.activeValues[0]?.id ?? ''
  formStatus.value = 'active'
  goalDialogOpen.value = true
}

function openEditGoal(goal: Goal) {
  editingGoalId.value = goal.id
  formTitle.value = goal.title
  formDesc.value = goal.description
  formYear.value = goal.year
  formValueId.value = goal.valueId ?? ''
  formStatus.value = goal.status
  goalDialogOpen.value = true
}

function saveGoal() {
  if (!formTitle.value.trim()) return
  const parsedYear = Math.max(2020, Math.min(2100, Number(formYear.value) || activeYear.value))
  if (editingGoalId.value) {
    goalsStore.updateGoal(editingGoalId.value, {
      title: formTitle.value,
      description: formDesc.value,
      year: parsedYear,
      valueId: formValueId.value,
      status: formStatus.value,
    })
    showToast('Goal updated')
  } else {
    const created = goalsStore.addGoal({
      title: formTitle.value,
      description: formDesc.value,
      valueId: formValueId.value || undefined,
      status: formStatus.value,
      year: parsedYear,
      createdAt: appStore.currentToday,
    })
    expandedIds.value.add(created.id)
    showToast(`${parsedYear} Goal created`)
  }
  goalDialogOpen.value = false
}

async function handleDeleteGoal(goal: Goal) {
  const ok = await confirm({
    title: `Delete "${goal.title}"?`,
    description: 'This removes the goal and its quarterly milestones.',
    confirmLabel: 'Delete Goal',
    tone: 'caution',
  })
  if (!ok) return
  goalsStore.deleteGoal(goal.id)
  showToast('Goal deleted', 'info')
}

// Quick add milestone per goal
const addingMsGoalId = ref<string | null>(null)
const msQuarter = ref<Quarter>('Q1')
const msTitle = ref('')

function startAddMilestone(goalId: string) {
  addingMsGoalId.value = goalId
  msQuarter.value = 'Q1'
  msTitle.value = ''
}

function saveMilestone(goalId: string) {
  if (!msTitle.value.trim()) return
  goalsStore.addMilestone(goalId, {
    quarter: msQuarter.value,
    title: msTitle.value,
  })
  addingMsGoalId.value = null
  msTitle.value = ''
  showToast('Milestone added')
}

// Inline edit milestone
const editingMsId = ref<string | null>(null)
const editMsQuarter = ref<Quarter>('Q1')
const editMsTitle = ref('')

function startEditMilestone(ms: Milestone) {
  editingMsId.value = ms.id
  editMsQuarter.value = ms.quarter
  editMsTitle.value = ms.title
}

function saveEditMilestone(goalId: string, milestoneId: string) {
  if (!editMsTitle.value.trim()) return
  goalsStore.updateMilestone(goalId, milestoneId, {
    quarter: editMsQuarter.value,
    title: editMsTitle.value,
  })
  editingMsId.value = null
  showToast('Milestone updated')
}
</script>

<template>
  <div class="space-y-6">
    <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div class="text-xs font-medium uppercase tracking-[0.1em] text-[var(--accent-primary)]">
          Direction · Annual &amp; Quarterly
        </div>
        <h1 class="mt-1 font-display text-3xl font-normal text-[var(--text-primary)]">
          Goals &amp; Milestones
        </h1>
        <p class="mt-1 text-sm text-[var(--text-muted)]">
          Gentle annual direction broken into seasonal Q1–Q4 checkpoints.
        </p>
      </div>

      <UiButton @click="openAddGoal">
        <Plus class="h-4 w-4" />
        <span>New Goal</span>
      </UiButton>
    </header>

    <!-- Filters -->
    <div class="flex flex-wrap items-center gap-3">
      <UiSelect v-model="filterYear" class="w-36">
        <option value="">All Years</option>
        <option v-for="yr in yearOptions" :key="yr" :value="String(yr)">
          {{ yr }}
        </option>
      </UiSelect>

      <UiSelect v-model="filterValueId" class="w-48">
        <option value="">All Core Values</option>
        <option v-for="v in valuesStore.activeValues" :key="v.id" :value="v.id">
          {{ v.name }}
        </option>
      </UiSelect>

      <UiSelect v-model="filterStatus" class="w-40">
        <option value="">All Statuses</option>
        <option v-for="s in statuses" :key="s.value" :value="s.value">
          {{ s.label }}
        </option>
      </UiSelect>

      <button
        v-if="filterYear || filterValueId || filterStatus"
        type="button"
        class="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] underline cursor-pointer"
        @click="filterYear = ''; filterValueId = ''; filterStatus = ''"
      >
        Clear filters
      </button>
    </div>

    <!-- Goals List -->
    <div v-if="filteredGoals.length > 0" class="space-y-4">
      <UiCard v-for="(goal, idx) in filteredGoals" :key="goal.id">
        <div class="flex items-start justify-between gap-4">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2 mb-1.5">
              <span
                class="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-medium tabular-nums text-[var(--text-muted)]"
                title="Goal priority order"
              >
                #{{ getGoalRank(goal.id) }}
              </span>
              <span
                class="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-medium tabular-nums text-[var(--text-secondary)]"
              >
                {{ goal.year }}
              </span>
              <ValueDot v-if="goal.valueId" :value-id="goal.valueId" show-label pill />
              <span
                class="rounded-full border border-[var(--border-subtle)] px-2.5 py-0.5 text-xs capitalize text-[var(--text-muted)]"
              >
                {{ goal.status }}
              </span>
            </div>

            <button
              type="button"
              class="flex items-center gap-2 text-left group cursor-pointer"
              @click="toggleExpand(goal.id)"
            >
              <ChevronDown
                v-if="expandedIds.has(goal.id)"
                class="h-4 w-4 shrink-0 text-[var(--text-muted)]"
              />
              <ChevronRight v-else class="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
              <h2 class="font-display text-xl font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                {{ goal.title }}
              </h2>
            </button>

            <p v-if="goal.description" class="mt-1.5 pl-6 text-sm text-[var(--text-secondary)]">
              {{ goal.description }}
            </p>
          </div>

          <div class="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              :disabled="idx === 0"
              class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              title="Move goal up"
              aria-label="Move goal up"
              @click="moveGoal(goal.id, 'up')"
            >
              <ArrowUp class="h-4 w-4" />
            </button>
            <button
              type="button"
              :disabled="idx === filteredGoals.length - 1"
              class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              title="Move goal down"
              aria-label="Move goal down"
              @click="moveGoal(goal.id, 'down')"
            >
              <ArrowDown class="h-4 w-4" />
            </button>
            <button
              type="button"
              class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
              aria-label="Edit goal"
              @click="openEditGoal(goal)"
            >
              <Pencil class="h-4 w-4" />
            </button>
            <button
              type="button"
              class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--val-terracotta)] cursor-pointer"
              aria-label="Delete goal"
              @click="handleDeleteGoal(goal)"
            >
              <Trash2 class="h-4 w-4" />
            </button>
          </div>
        </div>

        <!-- Calm Progress Bar -->
        <div class="mt-4 pl-6">
          <div class="flex items-center justify-between text-xs text-[var(--text-muted)] mb-1.5">
            <span>Milestones</span>
            <span class="tabular-nums">
              {{ goalsStore.getGoalProgress(goal).completed }} of
              {{ goalsStore.getGoalProgress(goal).total }} completed ({{
                goalsStore.getGoalProgress(goal).percent
              }}%)
            </span>
          </div>
          <div class="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
            <div
              class="h-full rounded-full transition-all duration-300"
              :style="{
                width: `${goalsStore.getGoalProgress(goal).percent}%`,
                backgroundColor: getGoalAccent(goal).varName,
              }"
            />
          </div>
        </div>

        <!-- Expandable Q1-Q4 Milestones -->
        <div v-if="expandedIds.has(goal.id)" class="mt-5 pl-6 space-y-2.5">
          <div
            v-for="q in quarters"
            :key="q"
            class="space-y-1.5"
          >
            <template
              v-for="ms in goal.milestones.filter((m) => m.quarter === q)"
              :key="ms.id"
            >
              <div
                class="group rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 px-3.5 py-2.5"
              >
                <form
                  v-if="editingMsId === ms.id"
                  class="flex flex-wrap items-center gap-2"
                  @submit.prevent="saveEditMilestone(goal.id, ms.id)"
                >
                  <UiSelect v-model="editMsQuarter" class="w-24">
                    <option v-for="qt in quarters" :key="qt" :value="qt">{{ qt }}</option>
                  </UiSelect>
                  <UiInput
                    v-model="editMsTitle"
                    placeholder="Milestone title…"
                    class="flex-1 min-w-[200px]"
                    required
                  />
                  <div class="flex items-center gap-1.5">
                    <UiButton variant="ghost" size="sm" @click="editingMsId = null">Cancel</UiButton>
                    <UiButton type="submit" size="sm">Save</UiButton>
                  </div>
                </form>

                <div v-else class="flex items-start gap-3">
                  <button
                    type="button"
                    :aria-label="ms.completed ? 'Mark milestone incomplete' : 'Mark milestone complete'"
                    :class="[
                      'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer',
                      ms.completed
                        ? 'text-[var(--accent-primary-fg)]'
                        : 'border-[var(--border-strong)] hover:border-[var(--accent-primary)]',
                    ]"
                    :style="
                      ms.completed
                        ? {
                            backgroundColor: getGoalAccent(goal).varName,
                            borderColor: getGoalAccent(goal).varName,
                          }
                        : undefined
                    "
                    @click="goalsStore.toggleMilestone(goal.id, ms.id, appStore.currentToday)"
                  >
                    <Check v-if="ms.completed" class="h-3 w-3 stroke-[2.5]" />
                  </button>
                  <span
                    class="mt-0.5 rounded-md bg-[var(--bg-subtle)] px-1.5 py-0.5 text-xs font-medium tabular-nums text-[var(--text-muted)]"
                  >
                    {{ ms.quarter }}
                  </span>
                  <span
                    :class="[
                      'flex-1 text-sm',
                      ms.completed
                        ? 'line-through text-[var(--text-muted)]'
                        : 'text-[var(--text-primary)]',
                    ]"
                  >
                    {{ ms.title }}
                  </span>
                  <div class="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      class="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                      title="Edit milestone"
                      aria-label="Edit milestone"
                      @click="startEditMilestone(ms)"
                    >
                      <Pencil class="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      class="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--val-terracotta)] cursor-pointer"
                      title="Delete milestone"
                      aria-label="Delete milestone"
                      @click="goalsStore.deleteMilestone(goal.id, ms.id)"
                    >
                      <Trash2 class="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </template>
          </div>

          <!-- Inline Add Milestone -->
          <form
            v-if="addingMsGoalId === goal.id"
            class="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 p-3"
            @submit.prevent="saveMilestone(goal.id)"
          >
            <UiSelect v-model="msQuarter" class="w-24">
              <option v-for="q in quarters" :key="q" :value="q">{{ q }}</option>
            </UiSelect>
            <UiInput
              v-model="msTitle"
              placeholder="Checkpoint for this quarter…"
              class="flex-1 min-w-[200px]"
              required
            />
            <div class="flex items-center gap-1.5">
              <UiButton variant="ghost" size="sm" @click="addingMsGoalId = null">Cancel</UiButton>
              <UiButton type="submit" size="sm">Add</UiButton>
            </div>
          </form>

          <UiButton
            v-else
            variant="ghost"
            size="sm"
            class="mt-1"
            @click="startAddMilestone(goal.id)"
          >
            <Plus class="h-3.5 w-3.5" />
            <span>Add Q1–Q4 Milestone</span>
          </UiButton>
        </div>
      </UiCard>
    </div>

    <UiEmptyState
      v-else
      :icon="Target"
      title="No matching goals"
      description="Create a calm annual intention or clear your current filters."
    >
      <template #action>
        <UiButton @click="openAddGoal">
          <Plus class="h-4 w-4" />
          <span>New Goal</span>
        </UiButton>
      </template>
    </UiEmptyState>

    <!-- Goal Dialog -->
    <UiDialog
      :open="goalDialogOpen"
      :title="editingGoalId ? 'Edit Goal' : 'New Goal'"
      subtitle="Keep annual goals spacious, meaningful, and tied to your Core Values."
      @close="goalDialogOpen = false"
    >
      <form id="goal-form" class="space-y-4" @submit.prevent="saveGoal">
        <div class="grid grid-cols-1 sm:grid-cols-[1fr_110px] gap-3">
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Goal Title
            </label>
            <UiInput v-model="formTitle" placeholder="e.g., Build Sustainable Strength & Longevity" required />
          </div>
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Year
            </label>
            <UiInput v-model.number="formYear" type="number" min="2020" max="2100" required />
          </div>
        </div>

        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Description
          </label>
          <UiTextarea v-model="formDesc" :rows="3" placeholder="Why does this matter for this chapter?" />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Core Value
            </label>
            <UiSelect v-model="formValueId">
              <option value="">None</option>
              <option v-for="v in valuesStore.activeValues" :key="v.id" :value="v.id">
                {{ v.name }}
              </option>
            </UiSelect>
          </div>
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Status
            </label>
            <UiSelect v-model="formStatus">
              <option v-for="s in statuses" :key="s.value" :value="s.value">{{ s.label }}</option>
            </UiSelect>
          </div>
        </div>
      </form>

      <template #footer>
        <UiButton variant="ghost" @click="goalDialogOpen = false">Cancel</UiButton>
        <UiButton type="submit" form="goal-form">
          {{ editingGoalId ? 'Save Changes' : 'Create Goal' }}
        </UiButton>
      </template>
    </UiDialog>
  </div>
</template>
