<script setup lang="ts">
import { ref } from 'vue'
import {
  Plus,
  Pencil,
  ArrowUp,
  ArrowDown,
  Archive,
  ArchiveRestore,
  Trash2,
  Compass,
} from 'lucide-vue-next'
import type { CoreValue, CoreValueColorKey } from '@/types/domain'
import { useValuesStore } from '@/modules/values/valuesStore'
import { useAppStore } from '@/stores/appStore'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { VALUE_COLOR_PALETTE, getValueColorTokens } from '@/lib/colors'
import UiCard from '@/components/ui/UiCard.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiTextarea from '@/components/ui/UiTextarea.vue'
import UiEmptyState from '@/components/ui/UiEmptyState.vue'

const valuesStore = useValuesStore()
const appStore = useAppStore()
const { showToast } = useToast()
const { confirm } = useConfirm()

const showArchived = ref(false)
const dialogOpen = ref(false)
const editingId = ref<string | null>(null)

const formName = ref('')
const formDescription = ref('')
const formColor = ref<CoreValueColorKey>('sage')

function openAdd() {
  editingId.value = null
  formName.value = ''
  formDescription.value = ''
  formColor.value = 'sage'
  dialogOpen.value = true
}

function openEdit(val: CoreValue) {
  editingId.value = val.id
  formName.value = val.name
  formDescription.value = val.description
  formColor.value = val.color
  dialogOpen.value = true
}

function saveValue() {
  if (!formName.value.trim()) return
  if (editingId.value) {
    valuesStore.updateValue(editingId.value, {
      name: formName.value,
      description: formDescription.value,
      color: formColor.value,
    })
    showToast('Core Value updated')
  } else {
    valuesStore.addValue({
      name: formName.value,
      description: formDescription.value,
      color: formColor.value,
      createdAt: appStore.currentToday,
    })
    showToast('Core Value added')
  }
  dialogOpen.value = false
}

async function handleDelete(val: CoreValue) {
  const ok = await confirm({
    title: `Delete "${val.name}"?`,
    description:
      'Existing goals, habits, and journal entries will stay intact, but will no longer show this Core Value link.',
    confirmLabel: 'Delete Value',
    tone: 'caution',
  })
  if (!ok) return
  valuesStore.deleteValue(val.id)
  showToast('Core Value deleted', 'info')
}
</script>

<template>
  <div class="space-y-6">
    <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div class="text-xs font-medium uppercase tracking-[0.1em] text-[var(--accent-primary)]">
          Direction · Permanent Anchor
        </div>
        <h1 class="mt-1 font-display text-3xl font-normal text-[var(--text-primary)]">
          Core Values
        </h1>
        <p class="mt-1 text-sm text-[var(--text-muted)]">
          Why things matter. Every downstream Goal, Habit, Priority, Journal entry, and Monthly Score inherits these gentle colours.
        </p>
      </div>

      <UiButton @click="openAdd">
        <Plus class="h-4 w-4" />
        <span>New Core Value</span>
      </UiButton>
    </header>

    <!-- Active Values Grid -->
    <div v-if="valuesStore.activeValues.length > 0" class="grid gap-4 md:grid-cols-2">
      <UiCard
        v-for="(val, idx) in valuesStore.activeValues"
        :key="val.id"
        class="relative overflow-hidden"
      >
        <div
          class="absolute inset-x-0 top-0 h-1.5"
          :style="{ backgroundColor: getValueColorTokens(val.color).varName }"
        />
        <div class="flex items-start justify-between gap-3 pt-1">
          <div class="flex items-center gap-2.5">
            <span
              class="h-3.5 w-3.5 rounded-full shrink-0"
              :style="{ backgroundColor: getValueColorTokens(val.color).varName }"
            />
            <h2 class="font-display text-xl font-medium text-[var(--text-primary)]">
              {{ val.name }}
            </h2>
          </div>

          <div class="flex items-center gap-0.5">
            <button
              type="button"
              :disabled="idx === 0"
              class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] disabled:opacity-30 cursor-pointer"
              aria-label="Move value up"
              @click="valuesStore.moveValue(val.id, 'up')"
            >
              <ArrowUp class="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              :disabled="idx === valuesStore.activeValues.length - 1"
              class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] disabled:opacity-30 cursor-pointer"
              aria-label="Move value down"
              @click="valuesStore.moveValue(val.id, 'down')"
            >
              <ArrowDown class="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
              aria-label="Edit value"
              @click="openEdit(val)"
            >
              <Pencil class="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              class="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
              title="Archive value"
              aria-label="Archive value"
              @click="valuesStore.toggleArchive(val.id)"
            >
              <Archive class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <p class="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
          {{ val.description || 'No description yet.' }}
        </p>

        <div class="mt-4 flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span
            class="rounded-full px-2.5 py-0.5 font-medium"
            :style="{
              backgroundColor: getValueColorTokens(val.color).softVarName,
              color: getValueColorTokens(val.color).varName,
            }"
          >
            {{ getValueColorTokens(val.color).label }}
          </span>
          <button
            type="button"
            class="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--val-terracotta)] cursor-pointer"
            @click="handleDelete(val)"
          >
            <Trash2 class="h-3 w-3" />
            <span>Delete</span>
          </button>
        </div>
      </UiCard>
    </div>

    <UiEmptyState
      v-else
      :icon="Compass"
      title="No active Core Values"
      description="Define 3 to 5 enduring values to anchor your retirement rhythm."
    >
      <template #action>
        <UiButton @click="openAdd">
          <Plus class="h-4 w-4" />
          <span>Add Core Value</span>
        </UiButton>
      </template>
    </UiEmptyState>

    <!-- Archived Values Section -->
    <div v-if="valuesStore.archivedValues.length > 0" class="pt-2">
      <button
        type="button"
        class="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
        @click="showArchived = !showArchived"
      >
        {{ showArchived ? 'Hide' : 'Show' }} archived values ({{ valuesStore.archivedValues.length }})
      </button>

      <div v-if="showArchived" class="mt-3 grid gap-3 md:grid-cols-2">
        <UiCard
          v-for="val in valuesStore.archivedValues"
          :key="val.id"
          class="opacity-75"
        >
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span
                class="h-2.5 w-2.5 rounded-full"
                :style="{ backgroundColor: getValueColorTokens(val.color).varName }"
              />
              <span class="font-medium text-sm text-[var(--text-primary)]">{{ val.name }}</span>
            </div>
            <UiButton
              variant="secondary"
              size="sm"
              @click="valuesStore.toggleArchive(val.id)"
            >
              <ArchiveRestore class="h-3.5 w-3.5" />
              <span>Restore</span>
            </UiButton>
          </div>
          <p class="mt-2 text-xs text-[var(--text-muted)]">{{ val.description }}</p>
        </UiCard>
      </div>
    </div>

    <!-- Add / Edit Value Dialog -->
    <UiDialog
      :open="dialogOpen"
      :title="editingId ? 'Edit Core Value' : 'New Core Value'"
      subtitle="Choose a calm colour that will carry through your goals and habits."
      @close="dialogOpen = false"
    >
      <form id="value-form" class="space-y-4" @submit.prevent="saveValue">
        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            Value Name
          </label>
          <UiInput v-model="formName" placeholder="e.g., Inner Peace" required />
        </div>

        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
            What this means to you
          </label>
          <UiTextarea
            v-model="formDescription"
            :rows="3"
            placeholder="Describe how you want this value to feel in daily life…"
          />
        </div>

        <div>
          <label class="block text-xs font-medium text-[var(--text-secondary)] mb-2">
            Colour Accent
          </label>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              v-for="palette in VALUE_COLOR_PALETTE"
              :key="palette.key"
              type="button"
              :class="[
                'flex items-center gap-2 rounded-xl border px-3 py-2 text-xs transition-all cursor-pointer',
                formColor === palette.key
                  ? 'border-[var(--text-primary)] bg-[var(--bg-subtle)] font-medium'
                  : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]',
              ]"
              @click="formColor = palette.key"
            >
              <span
                class="h-3.5 w-3.5 rounded-full shrink-0"
                :style="{ backgroundColor: palette.varName }"
              />
              <span class="truncate">{{ palette.label.split(' ')[0] }}</span>
            </button>
          </div>
        </div>
      </form>

      <template #footer>
        <UiButton variant="ghost" @click="dialogOpen = false">Cancel</UiButton>
        <UiButton type="submit" form="value-form">
          {{ editingId ? 'Save Changes' : 'Create Value' }}
        </UiButton>
      </template>
    </UiDialog>
  </div>
</template>
