import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { HabitFrequency, ISODate, Routine, WeekdayNumber } from '@/types/domain'
import { createId } from '@/lib/utils'
import { isHabitScheduledForDate, timeToMinutes } from '@/lib/dates'

export const useRoutinesStore = defineStore('routines', () => {
  const routines = ref<Routine[]>([])

  const activeRoutines = computed(() =>
    [...routines.value]
      .filter((r) => !r.archived)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime))
  )

  const archivedRoutines = computed(() =>
    [...routines.value]
      .filter((r) => r.archived)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime))
  )

  function getRoutineById(id?: string): Routine | undefined {
    if (!id) return undefined
    return routines.value.find((r) => r.id === id)
  }

  function getRoutinesForDate(date: ISODate): Routine[] {
    return activeRoutines.value.filter((r) => isHabitScheduledForDate(r, date))
  }

  function addRoutine(input: {
    title: string
    startTime: string
    durationMinutes?: number
    frequency: HabitFrequency
    customDays?: WeekdayNumber[]
    valueId?: string
    notes?: string
    createdAt: ISODate
  }) {
    const routine: Routine = {
      id: createId('rtn'),
      title: input.title.trim(),
      startTime: input.startTime,
      durationMinutes: input.durationMinutes ?? 30,
      frequency: input.frequency,
      customDays: input.frequency === 'custom' ? input.customDays ?? [1, 3, 5] : undefined,
      valueId: input.valueId || undefined,
      notes: input.notes?.trim() || undefined,
      archived: false,
      createdAt: input.createdAt,
    }
    routines.value.push(routine)
    return routine
  }

  function updateRoutine(
    id: string,
    patch: Partial<
      Pick<
        Routine,
        'title' | 'startTime' | 'durationMinutes' | 'frequency' | 'customDays' | 'valueId' | 'notes'
      >
    >
  ) {
    const target = routines.value.find((r) => r.id === id)
    if (!target) return
    if (patch.title !== undefined) target.title = patch.title.trim()
    if (patch.startTime !== undefined) target.startTime = patch.startTime
    if (patch.durationMinutes !== undefined) target.durationMinutes = patch.durationMinutes
    if (patch.frequency !== undefined) target.frequency = patch.frequency
    if ('customDays' in patch) target.customDays = patch.customDays
    if ('valueId' in patch) target.valueId = patch.valueId || undefined
    if ('notes' in patch) target.notes = patch.notes?.trim() || undefined
  }

  function toggleArchive(id: string) {
    const target = routines.value.find((r) => r.id === id)
    if (!target) return
    target.archived = !target.archived
  }

  function deleteRoutine(id: string) {
    routines.value = routines.value.filter((r) => r.id !== id)
  }

  function hydrate(next: Routine[]) {
    routines.value = next.map((r) => ({
      ...r,
      customDays: r.customDays ? [...r.customDays] : undefined,
    }))
  }

  return {
    routines,
    activeRoutines,
    archivedRoutines,
    getRoutineById,
    getRoutinesForDate,
    addRoutine,
    updateRoutine,
    toggleArchive,
    deleteRoutine,
    hydrate,
  }
})
