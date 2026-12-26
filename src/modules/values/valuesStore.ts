import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { CoreValue, CoreValueColorKey, ISODate } from '@/types/domain'
import { createId } from '@/lib/utils'

export const useValuesStore = defineStore('values', () => {
  const values = ref<CoreValue[]>([])

  const activeValues = computed(() =>
    [...values.value].filter((v) => !v.archived).sort((a, b) => a.order - b.order)
  )

  const archivedValues = computed(() =>
    [...values.value].filter((v) => v.archived).sort((a, b) => a.order - b.order)
  )

  function getValueById(id?: string): CoreValue | undefined {
    if (!id) return undefined
    return values.value.find((v) => v.id === id)
  }

  function addValue(input: {
    name: string
    description: string
    color: CoreValueColorKey
    createdAt: ISODate
  }) {
    const maxOrder = values.value.reduce((m, v) => Math.max(m, v.order), -1)
    const item: CoreValue = {
      id: createId('val'),
      name: input.name.trim(),
      description: input.description.trim(),
      color: input.color,
      order: maxOrder + 1,
      archived: false,
      createdAt: input.createdAt,
    }
    values.value.push(item)
    return item
  }

  function updateValue(
    id: string,
    patch: Partial<Pick<CoreValue, 'name' | 'description' | 'color'>>
  ) {
    const target = values.value.find((v) => v.id === id)
    if (!target) return
    if (patch.name !== undefined) target.name = patch.name.trim()
    if (patch.description !== undefined) target.description = patch.description.trim()
    if (patch.color !== undefined) target.color = patch.color
  }

  function toggleArchive(id: string) {
    const target = values.value.find((v) => v.id === id)
    if (!target) return
    target.archived = !target.archived
  }

  function moveValue(id: string, direction: 'up' | 'down') {
    const list = activeValues.value
    const idx = list.findIndex((v) => v.id === id)
    if (idx === -1) return
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1
    if (swapIdx < 0 || swapIdx >= list.length) return

    const a = list[idx]
    const b = list[swapIdx]
    const tmp = a.order
    a.order = b.order
    b.order = tmp
  }

  function deleteValue(id: string) {
    values.value = values.value.filter((v) => v.id !== id)
  }

  function hydrate(next: CoreValue[]) {
    values.value = next.map((v) => ({ ...v }))
  }

  return {
    values,
    activeValues,
    archivedValues,
    getValueById,
    addValue,
    updateValue,
    toggleArchive,
    moveValue,
    deleteValue,
    hydrate,
  }
})
