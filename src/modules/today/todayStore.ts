import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { DailyPriority, DailyReview, ISODate, ScheduleBlock } from '@/types/domain'
import { createId } from '@/lib/utils'
import { timeToMinutes } from '@/lib/dates'

export const useTodayStore = defineStore('today', () => {
  const dailyPriorities = ref<DailyPriority[]>([])
  const scheduleBlocks = ref<ScheduleBlock[]>([])
  const dailyReviews = ref<Record<ISODate, DailyReview>>({})

  // --- Daily Priorities ---
  function getPrioritiesForDate(date: ISODate): DailyPriority[] {
    return dailyPriorities.value
      .filter((p) => p.date === date)
      .sort((a, b) => a.order - b.order)
  }

  function addPriority(input: { date: ISODate; title: string; valueId?: string }) {
    const existing = getPrioritiesForDate(input.date)
    const maxOrder = existing.reduce((m, p) => Math.max(m, p.order), -1)
    const item: DailyPriority = {
      id: createId('dp'),
      date: input.date,
      title: input.title.trim(),
      completed: false,
      valueId: input.valueId || undefined,
      order: maxOrder + 1,
    }
    dailyPriorities.value.push(item)
    return item
  }

  function updatePriority(id: string, patch: Partial<Pick<DailyPriority, 'title' | 'valueId'>>) {
    const target = dailyPriorities.value.find((p) => p.id === id)
    if (!target) return
    if (patch.title !== undefined) target.title = patch.title.trim()
    if (patch.valueId !== undefined) target.valueId = patch.valueId || undefined
  }

  function togglePriority(id: string) {
    const target = dailyPriorities.value.find((p) => p.id === id)
    if (!target) return
    target.completed = !target.completed
  }

  function deletePriority(id: string) {
    dailyPriorities.value = dailyPriorities.value.filter((p) => p.id !== id)
  }

  // --- Schedule Blocks (06:00 - 24:00 = 18 hours = 1080 minutes) ---
  function getBlocksForDate(date: ISODate): ScheduleBlock[] {
    return scheduleBlocks.value
      .filter((b) => b.date === date)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime))
  }

  function getOpenSpacePercent(date: ISODate): number {
    const totalDayMinutes = 18 * 60 // 06:00 to 24:00
    const blocks = getBlocksForDate(date)
    const scheduledMinutes = blocks.reduce((sum, b) => sum + b.durationMinutes, 0)
    const clamped = Math.min(totalDayMinutes, scheduledMinutes)
    return Math.max(0, Math.round(((totalDayMinutes - clamped) / totalDayMinutes) * 100))
  }

  function addScheduleBlock(input: {
    date: ISODate
    startTime: string
    durationMinutes: number
    label: string
    valueId?: string
    linkedActionId?: string
    linkedHabitId?: string
    linkedRoutineId?: string
    notes?: string
  }) {
    const block: ScheduleBlock = {
      id: createId('sb'),
      date: input.date,
      startTime: input.startTime,
      durationMinutes: input.durationMinutes,
      label: input.label.trim(),
      valueId: input.valueId || undefined,
      linkedActionId: input.linkedActionId || undefined,
      linkedHabitId: input.linkedHabitId || undefined,
      linkedRoutineId: input.linkedRoutineId || undefined,
      notes: input.notes?.trim() || undefined,
    }
    scheduleBlocks.value.push(block)
    return block
  }

  function updateScheduleBlock(
    id: string,
    patch: Partial<
      Pick<
        ScheduleBlock,
        | 'startTime'
        | 'durationMinutes'
        | 'label'
        | 'valueId'
        | 'linkedActionId'
        | 'linkedHabitId'
        | 'linkedRoutineId'
        | 'notes'
      >
    >
  ) {
    const target = scheduleBlocks.value.find((b) => b.id === id)
    if (!target) return
    if (patch.startTime !== undefined) target.startTime = patch.startTime
    if (patch.durationMinutes !== undefined) target.durationMinutes = patch.durationMinutes
    if (patch.label !== undefined) target.label = patch.label.trim()
    if (patch.valueId !== undefined) target.valueId = patch.valueId || undefined
    if (patch.linkedActionId !== undefined) target.linkedActionId = patch.linkedActionId || undefined
    if (patch.linkedHabitId !== undefined) target.linkedHabitId = patch.linkedHabitId || undefined
    if (patch.linkedRoutineId !== undefined) target.linkedRoutineId = patch.linkedRoutineId || undefined
    if (patch.notes !== undefined) target.notes = patch.notes?.trim() || undefined
  }

  function deleteScheduleBlock(id: string) {
    scheduleBlocks.value = scheduleBlocks.value.filter((b) => b.id !== id)
  }

  // --- Daily Review (auto-saving per date without overwriting other dates) ---
  function getReviewForDate(date: ISODate): DailyReview {
    return (
      dailyReviews.value[date] ?? {
        date,
        peaceRating: null,
        winPrompt: '',
        frictionPrompt: '',
        tomorrowFocus: '',
        updatedAt: '',
      }
    )
  }

  function saveReview(
    date: ISODate,
    patch: Partial<Pick<DailyReview, 'peaceRating' | 'winPrompt' | 'frictionPrompt' | 'tomorrowFocus'>>
  ) {
    const current = getReviewForDate(date)
    dailyReviews.value[date] = {
      ...current,
      ...patch,
      date,
      updatedAt: new Date().toISOString(),
    }
  }

  function getAveragePeaceRating(dates: ISODate[]): { average: number | null; count: number } {
    const ratings: number[] = []
    for (const d of dates) {
      const r = dailyReviews.value[d]?.peaceRating
      if (typeof r === 'number' && r >= 1 && r <= 5) {
        ratings.push(r)
      }
    }
    if (ratings.length === 0) return { average: null, count: 0 }
    const avg = ratings.reduce((a, b) => a + b, 0) / ratings.length
    return { average: Number(avg.toFixed(1)), count: ratings.length }
  }

  function hydrate(next: {
    dailyPriorities: DailyPriority[]
    scheduleBlocks: ScheduleBlock[]
    dailyReviews: Record<ISODate, DailyReview>
  }) {
    dailyPriorities.value = next.dailyPriorities.map((p) => ({ ...p }))
    scheduleBlocks.value = next.scheduleBlocks.map((b) => ({ ...b }))
    dailyReviews.value = Object.fromEntries(
      Object.entries(next.dailyReviews).map(([k, v]) => [k, { ...v }])
    )
  }

  return {
    dailyPriorities,
    scheduleBlocks,
    dailyReviews,
    getPrioritiesForDate,
    addPriority,
    updatePriority,
    togglePriority,
    deletePriority,
    getBlocksForDate,
    getOpenSpacePercent,
    addScheduleBlock,
    updateScheduleBlock,
    deleteScheduleBlock,
    getReviewForDate,
    saveReview,
    getAveragePeaceRating,
    hydrate,
  }
})
