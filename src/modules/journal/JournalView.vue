<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  Plus,
  Search,
  Eye,
  Edit3,
  Trash2,
  BookOpen,
  Sparkles,
  X,
} from 'lucide-vue-next'
import type { JournalMood } from '@/types/domain'
import { useJournalStore } from '@/modules/journal/journalStore'
import { useValuesStore } from '@/modules/values/valuesStore'
import { useAppStore } from '@/stores/appStore'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { formatFriendlyDate, formatShortDate } from '@/lib/dates'
import { renderMarkdown } from '@/lib/markdown'
import UiCard from '@/components/ui/UiCard.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiTextarea from '@/components/ui/UiTextarea.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiEmptyState from '@/components/ui/UiEmptyState.vue'
import ValueDot from '@/components/ValueDot.vue'

const journalStore = useJournalStore()
const valuesStore = useValuesStore()
const appStore = useAppStore()
const { showToast } = useToast()
const { confirm } = useConfirm()

const moods: JournalMood[] = ['Calm', 'Grateful', 'Energized', 'Reflective', 'Tired']

const searchQuery = ref('')
const filterMood = ref('')
const filterTag = ref('')
const filterValueId = ref('')

const filteredEntries = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return journalStore.sortedEntries.filter((e) => {
    if (filterMood.value && e.mood !== filterMood.value) return false
    if (filterTag.value && !e.tags.includes(filterTag.value)) return false
    if (filterValueId.value && e.valueId !== filterValueId.value) return false
    if (q) {
      const hay = `${e.title} ${e.content} ${e.gratitude} ${e.tags.join(' ')}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
})

const selectedId = ref<string | null>(journalStore.sortedEntries[0]?.id ?? null)
const mode = ref<'edit' | 'preview'>('preview')
const newTagInput = ref('')

const selectedEntry = computed(() =>
  journalStore.entries.find((e) => e.id === selectedId.value) ?? null
)

watch(
  () => filteredEntries.value,
  (list) => {
    if (list.length > 0 && !list.some((e) => e.id === selectedId.value)) {
      selectedId.value = list[0].id
    }
  }
)

const renderedHtml = computed(() =>
  selectedEntry.value ? renderMarkdown(selectedEntry.value.content) : ''
)

function createNewEntry() {
  const created = journalStore.addEntry({
    date: appStore.currentToday,
    title: 'Quiet Reflection',
    content: '',
    gratitude: '',
    mood: 'Calm',
    tags: [],
  })
  selectedId.value = created.id
  mode.value = 'edit'
  showToast('New journal entry started')
}

function addTag() {
  if (!selectedEntry.value) return
  const clean = newTagInput.value.trim().toLowerCase().replace(/^#/, '')
  if (!clean) return
  if (!selectedEntry.value.tags.includes(clean)) {
    journalStore.updateEntry(selectedEntry.value.id, {
      tags: [...selectedEntry.value.tags, clean],
    })
  }
  newTagInput.value = ''
}

function removeTag(tag: string) {
  if (!selectedEntry.value) return
  journalStore.updateEntry(selectedEntry.value.id, {
    tags: selectedEntry.value.tags.filter((t) => t !== tag),
  })
}

async function handleDelete() {
  if (!selectedEntry.value) return
  const ok = await confirm({
    title: `Delete "${selectedEntry.value.title}"?`,
    description: 'This journal entry will be permanently removed from local storage.',
    confirmLabel: 'Delete Entry',
    tone: 'caution',
  })
  if (!ok) return
  const deletingId = selectedEntry.value.id
  journalStore.deleteEntry(deletingId)
  selectedId.value = journalStore.sortedEntries[0]?.id ?? null
  showToast('Journal entry deleted', 'info')
}
</script>

<template>
  <div class="space-y-6">
    <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div class="text-xs font-medium uppercase tracking-[0.1em] text-[var(--accent-primary)]">
          Life · Private Long-form Space
        </div>
        <h1 class="mt-1 font-display text-3xl font-normal text-[var(--text-primary)]">
          Journal & Reflection
        </h1>
        <p class="mt-1 text-sm text-[var(--text-muted)]">
          Unhurried writing space separate from your quick evening check-in.
        </p>
      </div>

      <UiButton @click="createNewEntry">
        <Plus class="h-4 w-4" />
        <span>New Entry</span>
      </UiButton>
    </header>

    <div class="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)] items-start">
      <!-- Left Column: Search, Filters & Entry List -->
      <div class="space-y-4">
        <UiCard :padded="false" class="p-4 space-y-3">
          <div class="relative">
            <Search class="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
            <UiInput
              v-model="searchQuery"
              placeholder="Search entries…"
              class="pl-9"
            />
          </div>

          <div class="grid grid-cols-2 gap-2">
            <UiSelect v-model="filterMood">
              <option value="">All moods</option>
              <option v-for="m in moods" :key="m" :value="m">{{ m }}</option>
            </UiSelect>
            <UiSelect v-model="filterValueId">
              <option value="">All values</option>
              <option v-for="v in valuesStore.activeValues" :key="v.id" :value="v.id">
                {{ v.name }}
              </option>
            </UiSelect>
          </div>

          <UiSelect v-if="journalStore.allTags.length > 0" v-model="filterTag">
            <option value="">All tags</option>
            <option v-for="t in journalStore.allTags" :key="t" :value="t">#{{ t }}</option>
          </UiSelect>
        </UiCard>

        <div class="space-y-2 max-h-[600px] overflow-y-auto pr-0.5">
          <button
            v-for="entry in filteredEntries"
            :key="entry.id"
            type="button"
            :class="[
              'w-full rounded-2xl border p-4 text-left transition-all cursor-pointer',
              selectedId === entry.id
                ? 'border-[var(--accent-primary)] bg-[var(--bg-surface)] shadow-xs'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 hover:border-[var(--border-strong)]',
            ]"
            @click="selectedId = entry.id"
          >
            <div class="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
              <span class="tabular-nums">{{ formatShortDate(entry.date) }}</span>
              <span class="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px]">
                {{ entry.mood }}
              </span>
            </div>
            <div class="mt-1.5 font-display text-base font-medium text-[var(--text-primary)] line-clamp-1">
              {{ entry.title || 'Untitled Reflection' }}
            </div>
            <p class="mt-1 text-xs text-[var(--text-muted)] line-clamp-2">
              {{ entry.content.replace(/[#>*_`]/g, '') || 'No content yet…' }}
            </p>
            <div v-if="entry.valueId" class="mt-2">
              <ValueDot :value-id="entry.valueId" show-label />
            </div>
          </button>

          <div
            v-if="filteredEntries.length === 0"
            class="rounded-2xl border border-dashed border-[var(--border-strong)] p-6 text-center text-xs text-[var(--text-muted)]"
          >
            No journal entries match your filter.
          </div>
        </div>
      </div>

      <!-- Right Column: Calm Editor / Markdown Preview -->
      <UiCard v-if="selectedEntry" class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div class="flex items-center gap-2">
            <UiButton
              :variant="mode === 'edit' ? 'primary' : 'secondary'"
              size="sm"
              @click="mode = 'edit'"
            >
              <Edit3 class="h-3.5 w-3.5" />
              <span>Write</span>
            </UiButton>
            <UiButton
              :variant="mode === 'preview' ? 'primary' : 'secondary'"
              size="sm"
              @click="mode = 'preview'"
            >
              <Eye class="h-3.5 w-3.5" />
              <span>Read</span>
            </UiButton>
          </div>

          <div class="flex items-center gap-2">
            <span class="text-xs text-[var(--text-muted)]">Auto-saved</span>
            <UiButton variant="ghost" size="sm" @click="handleDelete">
              <Trash2 class="h-3.5 w-3.5 text-[var(--val-terracotta)]" />
              <span>Delete</span>
            </UiButton>
          </div>
        </div>

        <!-- EDIT MODE -->
        <div v-if="mode === 'edit'" class="space-y-4">
          <div class="grid gap-3 sm:grid-cols-3">
            <div>
              <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Date
              </label>
              <UiInput
                type="date"
                :model-value="selectedEntry.date"
                @update:model-value="journalStore.updateEntry(selectedEntry.id, { date: $event })"
              />
            </div>
            <div>
              <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Mood
              </label>
              <UiSelect
                :model-value="selectedEntry.mood"
                @update:model-value="
                  journalStore.updateEntry(selectedEntry.id, { mood: $event as JournalMood })
                "
              >
                <option v-for="m in moods" :key="m" :value="m">{{ m }}</option>
              </UiSelect>
            </div>
            <div>
              <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Core Value (optional)
              </label>
              <UiSelect
                :model-value="selectedEntry.valueId ?? ''"
                @update:model-value="
                  journalStore.updateEntry(selectedEntry.id, { valueId: $event || undefined })
                "
              >
                <option value="">None</option>
                <option v-for="v in valuesStore.activeValues" :key="v.id" :value="v.id">
                  {{ v.name }}
                </option>
              </UiSelect>
            </div>
          </div>

          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Title
            </label>
            <UiInput
              :model-value="selectedEntry.title"
              placeholder="Give this reflection a quiet title…"
              class="font-display text-lg"
              @update:model-value="journalStore.updateEntry(selectedEntry.id, { title: $event })"
            />
          </div>

          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Reflection (Markdown supported)
            </label>
            <UiTextarea
              :model-value="selectedEntry.content"
              :rows="11"
              placeholder="Write freely… Use # headings, > quotes, **bold**, or - lists."
              @update:model-value="journalStore.updateEntry(selectedEntry.id, { content: $event })"
            />
          </div>

          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Gratitude Note
            </label>
            <UiInput
              :model-value="selectedEntry.gratitude"
              placeholder="One small thing I am quietly thankful for…"
              @update:model-value="journalStore.updateEntry(selectedEntry.id, { gratitude: $event })"
            />
          </div>

          <!-- Tags -->
          <div>
            <label class="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Tags
            </label>
            <div class="flex flex-wrap items-center gap-1.5 mb-2">
              <span
                v-for="tag in selectedEntry.tags"
                :key="tag"
                class="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs text-[var(--text-secondary)]"
              >
                <span>#{{ tag }}</span>
                <button
                  type="button"
                  class="hover:text-[var(--val-terracotta)] cursor-pointer"
                  aria-label="Remove tag"
                  @click="removeTag(tag)"
                >
                  <X class="h-3 w-3" />
                </button>
              </span>
            </div>
            <form class="flex gap-2" @submit.prevent="addTag">
              <UiInput v-model="newTagInput" placeholder="Add a tag (e.g., family, morning)…" class="max-w-xs" />
              <UiButton type="submit" variant="secondary" size="sm">Add Tag</UiButton>
            </form>
          </div>
        </div>

        <!-- PREVIEW / READ MODE -->
        <article v-else class="space-y-5">
          <div class="space-y-2">
            <div class="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
              <span>{{ formatFriendlyDate(selectedEntry.date) }}</span>
              <span>•</span>
              <span class="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-medium text-[var(--text-secondary)]">
                {{ selectedEntry.mood }}
              </span>
              <ValueDot v-if="selectedEntry.valueId" :value-id="selectedEntry.valueId" show-label pill />
            </div>

            <h2 class="font-display text-2xl sm:text-3xl font-normal text-[var(--text-primary)]">
              {{ selectedEntry.title || 'Untitled Reflection' }}
            </h2>
          </div>

          <div
            v-if="selectedEntry.gratitude"
            class="flex items-start gap-2.5 rounded-xl bg-[var(--accent-primary-soft)]/60 px-4 py-3 text-sm text-[var(--text-secondary)]"
          >
            <Sparkles class="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
            <div>
              <span class="font-medium text-[var(--accent-primary)]">Gratitude: </span>
              <span>{{ selectedEntry.gratitude }}</span>
            </div>
          </div>

          <div class="zen-prose text-[15px] leading-relaxed" v-html="renderedHtml" />

          <div v-if="selectedEntry.tags.length > 0" class="flex flex-wrap gap-1.5 pt-3 border-t border-[var(--border-subtle)]">
            <span
              v-for="tag in selectedEntry.tags"
              :key="tag"
              class="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs text-[var(--text-muted)]"
            >
              #{{ tag }}
            </span>
          </div>
        </article>
      </UiCard>

      <UiEmptyState
        v-else
        :icon="BookOpen"
        title="Begin your 2027 journal"
        description="Write freely about retirement mornings, family dinners, or quiet lessons."
      >
        <template #action>
          <UiButton @click="createNewEntry">
            <Plus class="h-4 w-4" />
            <span>Write First Entry</span>
          </UiButton>
        </template>
      </UiEmptyState>
    </div>
  </div>
</template>
