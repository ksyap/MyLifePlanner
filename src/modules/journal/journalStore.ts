import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { ISODate, JournalEntry, JournalMood } from '@/types/domain'
import { createId } from '@/lib/utils'

export const useJournalStore = defineStore('journal', () => {
  const entries = ref<JournalEntry[]>([])

  const sortedEntries = computed(() =>
    [...entries.value].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date)
      return b.updatedAt.localeCompare(a.updatedAt)
    })
  )

  const allTags = computed(() => {
    const set = new Set<string>()
    for (const e of entries.value) {
      for (const t of e.tags) set.add(t)
    }
    return [...set].sort()
  })

  function addEntry(input: {
    date: ISODate
    title?: string
    content?: string
    gratitude?: string
    mood?: JournalMood
    tags?: string[]
    valueId?: string
  }) {
    const entry: JournalEntry = {
      id: createId('jrn'),
      date: input.date,
      title: input.title?.trim() || 'Untitled Reflection',
      content: input.content ?? '',
      gratitude: input.gratitude ?? '',
      mood: input.mood ?? 'Calm',
      tags: input.tags ? [...input.tags] : [],
      valueId: input.valueId || undefined,
      updatedAt: new Date().toISOString(),
    }
    entries.value.unshift(entry)
    return entry
  }

  function updateEntry(
    id: string,
    patch: Partial<Pick<JournalEntry, 'date' | 'title' | 'content' | 'gratitude' | 'mood' | 'tags' | 'valueId'>>
  ) {
    const target = entries.value.find((e) => e.id === id)
    if (!target) return
    if (patch.date !== undefined) target.date = patch.date
    if (patch.title !== undefined) target.title = patch.title
    if (patch.content !== undefined) target.content = patch.content
    if (patch.gratitude !== undefined) target.gratitude = patch.gratitude
    if (patch.mood !== undefined) target.mood = patch.mood
    if (patch.tags !== undefined) target.tags = [...patch.tags]
    if (patch.valueId !== undefined) target.valueId = patch.valueId || undefined
    target.updatedAt = new Date().toISOString()
  }

  function deleteEntry(id: string) {
    entries.value = entries.value.filter((e) => e.id !== id)
  }

  function hydrate(next: JournalEntry[]) {
    entries.value = next.map((e) => ({ ...e, tags: [...e.tags] }))
  }

  return {
    entries,
    sortedEntries,
    allTags,
    addEntry,
    updateEntry,
    deleteEntry,
    hydrate,
  }
})
