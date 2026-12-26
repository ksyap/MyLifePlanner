import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type {
  ActionBucket,
  ActionItem,
  ActionPriority,
  Habit,
  HabitFrequency,
  HabitLog,
  HabitStatus,
  ISODate,
  WeekdayNumber,
} from '@/types/domain'
import { createId } from '@/lib/utils'
import { isFutureDate, isHabitScheduledForDate } from '@/lib/dates'

const FORWARD_CYCLE: Record<HabitStatus, HabitStatus> = {
  empty: 'mvd',
  mvd: 'completed',
  completed: 'empty',
}

const BACKWARD_CYCLE: Record<HabitStatus, HabitStatus> = {
  empty: 'completed',
  completed: 'mvd',
  mvd: 'empty',
}

export const useHabitsStore = defineStore('habits', () => {
  const habits = ref<Habit[]>([])
  const habitLogs = ref<HabitLog[]>([])
  const actions = ref<ActionItem[]>([])

  const activeHabits = computed(() =>
    [...habits.value].filter((h) => !h.archived).sort((a, b) => a.order - b.order)
  )

  const archivedHabits = computed(() =>
    [...habits.value].filter((h) => h.archived).sort((a, b) => a.order - b.order)
  )

  function getHabitById(id?: string): Habit | undefined {
    if (!id) return undefined
    return habits.value.find((h) => h.id === id)
  }

  function getHabitsForDate(date: ISODate): Habit[] {
    return activeHabits.value.filter((h) => isHabitScheduledForDate(h, date))
  }

  function getHabitStatus(habitId: string, date: ISODate): HabitStatus {
    const log = habitLogs.value.find((l) => l.habitId === habitId && l.date === date)
    return log?.status ?? 'empty'
  }

  function setHabitStatus(habitId: string, date: ISODate, status: HabitStatus) {
    const idx = habitLogs.value.findIndex((l) => l.habitId === habitId && l.date === date)
    if (status === 'empty') {
      if (idx !== -1) habitLogs.value.splice(idx, 1)
      return
    }
    if (idx !== -1) {
      habitLogs.value[idx].status = status
    } else {
      habitLogs.value.push({
        id: createId('hl'),
        habitId,
        date,
        status,
      })
    }
  }

  /** Cycle habit status forward (Empty -> MVD -> Completed -> Empty) or backward */
  function cycleHabitStatus(habitId: string, date: ISODate, direction: 'forward' | 'backward' = 'forward') {
    const current = getHabitStatus(habitId, date)
    const next = direction === 'forward' ? FORWARD_CYCLE[current] : BACKWARD_CYCLE[current]
    setHabitStatus(habitId, date, next)
    return next
  }

  /**
   * Calculate habit consistency across a list of dates:
   * - Only counts scheduled habit occurrences
   * - Excludes future dates (> referenceToday)
   * - Both MVD and Completed count as showing up (MVD is not a failure!)
   */
  function getConsistencyStats(dates: ISODate[], referenceToday: ISODate) {
    const eligibleDates = dates.filter((d) => !isFutureDate(d, referenceToday))
    let scheduledTotal = 0
    let showedUpCount = 0
    let completedCount = 0
    let mvdCount = 0

    for (const date of eligibleDates) {
      for (const habit of activeHabits.value) {
        if (!isHabitScheduledForDate(habit, date)) continue
        scheduledTotal += 1
        const status = getHabitStatus(habit.id, date)
        if (status === 'completed') {
          completedCount += 1
          showedUpCount += 1
        } else if (status === 'mvd') {
          mvdCount += 1
          showedUpCount += 1
        }
      }
    }

    const rate = scheduledTotal === 0 ? 0 : showedUpCount / scheduledTotal
    return {
      scheduledTotal,
      showedUpCount,
      completedCount,
      mvdCount,
      percent: Math.round(rate * 100),
    }
  }

  function addHabit(input: {
    title: string
    valueId?: string
    goalId?: string
    fullTarget: string
    mvdLabel: string
    frequency: HabitFrequency
    customDays?: WeekdayNumber[]
    preferredTime?: string
    durationMinutes?: number
    createdAt: ISODate
  }) {
    const maxOrder = habits.value.reduce((m, h) => Math.max(m, h.order), -1)
    const habit: Habit = {
      id: createId('hab'),
      title: input.title.trim(),
      valueId: input.valueId || undefined,
      goalId: input.goalId || undefined,
      fullTarget: input.fullTarget.trim(),
      mvdLabel: input.mvdLabel.trim(),
      frequency: input.frequency,
      customDays: input.frequency === 'custom' ? [...(input.customDays ?? [1, 3, 5])] : undefined,
      preferredTime: input.preferredTime || undefined,
      durationMinutes: input.preferredTime ? (input.durationMinutes ?? 30) : undefined,
      archived: false,
      order: maxOrder + 1,
      createdAt: input.createdAt,
    }
    habits.value.push(habit)
    return habit
  }

  function updateHabit(
    id: string,
    patch: Partial<
      Pick<
        Habit,
        | 'title'
        | 'valueId'
        | 'goalId'
        | 'fullTarget'
        | 'mvdLabel'
        | 'frequency'
        | 'customDays'
        | 'preferredTime'
        | 'durationMinutes'
      >
    >
  ) {
    const target = habits.value.find((h) => h.id === id)
    if (!target) return
    if (patch.title !== undefined) target.title = patch.title.trim()
    if (patch.valueId !== undefined) target.valueId = patch.valueId || undefined
    if (patch.goalId !== undefined) target.goalId = patch.goalId || undefined
    if (patch.fullTarget !== undefined) target.fullTarget = patch.fullTarget.trim()
    if (patch.mvdLabel !== undefined) target.mvdLabel = patch.mvdLabel.trim()
    if (patch.frequency !== undefined) target.frequency = patch.frequency
    if (patch.customDays !== undefined) {
      target.customDays = target.frequency === 'custom' ? [...patch.customDays] : undefined
    }
    if (patch.preferredTime !== undefined) {
      target.preferredTime = patch.preferredTime || undefined
      if (!target.preferredTime) target.durationMinutes = undefined
    }
    if (patch.durationMinutes !== undefined && target.preferredTime) {
      target.durationMinutes = patch.durationMinutes
    }
  }

  function toggleArchiveHabit(id: string) {
    const target = habits.value.find((h) => h.id === id)
    if (!target) return
    target.archived = !target.archived
  }

  function deleteHabit(id: string) {
    habits.value = habits.value.filter((h) => h.id !== id)
    habitLogs.value = habitLogs.value.filter((l) => l.habitId !== id)
  }

  // --- Actions (One-off Tasks) ---

  function getActionById(id?: string): ActionItem | undefined {
    if (!id) return undefined
    return actions.value.find((a) => a.id === id)
  }

  function getActionsByBucket(bucket: ActionBucket): ActionItem[] {
    return actions.value.filter((a) => a.bucket === bucket)
  }

  /**
   * Returns actions relevant to a specific calendar date on the Today screen:
   * - Completed actions only appear on the exact date they were completed (completedAt === date).
   * - Incomplete 'today' bucket actions appear on today and future dates (rolling forward),
   *   never cluttering past dates.
   */
  function getActionsForDate(date: ISODate, referenceToday: ISODate): ActionItem[] {
    return actions.value
      .filter((a) => {
        if (a.completed) {
          return a.completedAt === date
        }
        if (date < referenceToday) {
          return false
        }
        return a.bucket === 'today' || a.dueDate === date
      })
      .sort((a, b) => Number(a.completed) - Number(b.completed))
  }

  /**
   * Returns 'week' bucket actions relevant to a specific Mon-Sun week on the Weekly screen:
   * - Completed actions only appear in the week they were completed (weekStart <= completedAt <= weekEnd).
   * - Incomplete 'week' bucket actions appear on the current week and future weeks (rolling forward),
   *   never cluttering past weeks.
   */
  function getActionsForWeek(
    weekStart: ISODate,
    weekEnd: ISODate,
    currentWeekStart: ISODate
  ): ActionItem[] {
    return actions.value
      .filter((a) => {
        if (a.bucket !== 'week') return false
        if (a.completed) {
          return Boolean(a.completedAt && a.completedAt >= weekStart && a.completedAt <= weekEnd)
        }
        return weekStart >= currentWeekStart
      })
      .sort((a, b) => Number(a.completed) - Number(b.completed))
  }

  function addAction(input: {
    title: string
    notes?: string
    priority?: ActionPriority
    bucket?: ActionBucket
    pinnedToday?: boolean
    dueDate?: ISODate
    valueId?: string
    goalId?: string
    milestoneId?: string
    createdAt: ISODate
  }) {
    const item: ActionItem = {
      id: createId('act'),
      title: input.title.trim(),
      notes: input.notes?.trim() || undefined,
      priority: input.priority ?? 'medium',
      bucket: input.bucket ?? 'today',
      pinnedToday: input.pinnedToday ?? false,
      dueDate: input.dueDate || undefined,
      completed: false,
      valueId: input.valueId || undefined,
      goalId: input.goalId || undefined,
      milestoneId: input.milestoneId || undefined,
      createdAt: input.createdAt,
    }
    actions.value.unshift(item)
    return item
  }

  function updateAction(
    id: string,
    patch: Partial<
      Pick<
        ActionItem,
        | 'title'
        | 'notes'
        | 'priority'
        | 'bucket'
        | 'pinnedToday'
        | 'dueDate'
        | 'valueId'
        | 'goalId'
        | 'milestoneId'
      >
    >
  ) {
    const target = actions.value.find((a) => a.id === id)
    if (!target) return
    if (patch.title !== undefined) target.title = patch.title.trim()
    if ('notes' in patch) target.notes = patch.notes?.trim() || undefined
    if (patch.priority !== undefined) target.priority = patch.priority
    if (patch.bucket !== undefined) {
      target.bucket = patch.bucket
      if (patch.bucket !== 'today') target.pinnedToday = false
    }
    if (patch.pinnedToday !== undefined) target.pinnedToday = patch.pinnedToday
    if ('dueDate' in patch) target.dueDate = patch.dueDate || undefined
    if ('valueId' in patch) target.valueId = patch.valueId || undefined
    if ('goalId' in patch) target.goalId = patch.goalId || undefined
    if ('milestoneId' in patch) target.milestoneId = patch.milestoneId || undefined
  }

  function togglePinAction(id: string): { ok: boolean; pinned: boolean } {
    const target = actions.value.find((a) => a.id === id)
    if (!target) return { ok: false, pinned: false }

    if (target.pinnedToday) {
      target.pinnedToday = false
      return { ok: true, pinned: false }
    }

    const currentlyPinnedCount = actions.value.filter(
      (a) => a.bucket === 'today' && a.pinnedToday && !a.completed
    ).length
    if (currentlyPinnedCount >= 3) {
      return { ok: false, pinned: false }
    }

    target.bucket = 'today'
    target.pinnedToday = true
    return { ok: true, pinned: true }
  }

  function toggleAction(id: string, today: ISODate) {
    const target = actions.value.find((a) => a.id === id)
    if (!target) return
    target.completed = !target.completed
    target.completedAt = target.completed ? today : undefined
  }

  function deleteAction(id: string) {
    actions.value = actions.value.filter((a) => a.id !== id)
  }

  function hydrate(next: { habits: Habit[]; habitLogs: HabitLog[]; actions: ActionItem[] }) {
    habits.value = next.habits.map((h) => ({
      ...h,
      customDays: h.customDays ? [...h.customDays] : undefined,
    }))
    habitLogs.value = next.habitLogs.map((l) => ({ ...l }))
    actions.value = next.actions.map((a) => ({ ...a }))
  }

  return {
    habits,
    habitLogs,
    actions,
    activeHabits,
    archivedHabits,
    getHabitById,
    getHabitsForDate,
    getHabitStatus,
    setHabitStatus,
    cycleHabitStatus,
    getConsistencyStats,
    addHabit,
    updateHabit,
    toggleArchiveHabit,
    deleteHabit,
    getActionById,
    getActionsByBucket,
    getActionsForDate,
    getActionsForWeek,
    addAction,
    updateAction,
    togglePinAction,
    toggleAction,
    deleteAction,
    hydrate,
  }
})
