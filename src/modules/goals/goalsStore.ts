import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Goal, GoalStatus, ISODate, Milestone, Quarter } from '@/types/domain'
import { createId } from '@/lib/utils'

export const useGoalsStore = defineStore('goals', () => {
  const goals = ref<Goal[]>([])

  const activeGoals = computed(() => goals.value.filter((g) => g.status === 'active'))

  function getGoalById(id?: string): Goal | undefined {
    if (!id) return undefined
    return goals.value.find((g) => g.id === id)
  }

  function getGoalProgress(goal: Goal): { completed: number; total: number; percent: number } {
    const total = goal.milestones.length
    if (total === 0) return { completed: 0, total: 0, percent: goal.status === 'completed' ? 100 : 0 }
    const completed = goal.milestones.filter((m) => m.completed).length
    return {
      completed,
      total,
      percent: Math.round((completed / total) * 100),
    }
  }

  function getMilestonesForQuarter(quarter: Quarter, year?: number) {
    return goals.value
      .filter((g) => g.status !== 'paused' && (year === undefined || g.year === year))
      .flatMap((goal) =>
        goal.milestones
          .filter((m) => m.quarter === quarter)
          .map((milestone) => ({ goal, milestone }))
      )
  }

  function addGoal(input: {
    title: string
    description: string
    valueId?: string
    status?: GoalStatus
    year?: number
    createdAt: ISODate
  }) {
    const maxOrder = goals.value.reduce((m, g, idx) => Math.max(m, g.order ?? idx), -1)
    const goal: Goal = {
      id: createId('goal'),
      year: input.year ?? new Date().getFullYear(),
      title: input.title.trim(),
      description: input.description.trim(),
      valueId: input.valueId || undefined,
      status: input.status ?? 'active',
      order: maxOrder + 1,
      milestones: [],
      createdAt: input.createdAt,
    }
    goals.value.push(goal)
    return goal
  }

  function moveGoal(id: string, direction: 'up' | 'down', visibleIds?: string[]) {
    const listIds = visibleIds ?? goals.value.map((g) => g.id)
    const visibleIdx = listIds.indexOf(id)
    if (visibleIdx === -1) return
    const swapVisibleIdx = direction === 'up' ? visibleIdx - 1 : visibleIdx + 1
    if (swapVisibleIdx < 0 || swapVisibleIdx >= listIds.length) return

    const targetId = listIds[swapVisibleIdx]
    const idxA = goals.value.findIndex((g) => g.id === id)
    const idxB = goals.value.findIndex((g) => g.id === targetId)
    if (idxA === -1 || idxB === -1) return

    const next = [...goals.value]
    const tmp = next[idxA]
    next[idxA] = next[idxB]
    next[idxB] = tmp
    next.forEach((g, i) => {
      g.order = i
    })
    goals.value = next
  }

  function updateGoal(
    id: string,
    patch: Partial<Pick<Goal, 'title' | 'description' | 'valueId' | 'status' | 'year'>>
  ) {
    const target = goals.value.find((g) => g.id === id)
    if (!target) return
    if (patch.title !== undefined) target.title = patch.title.trim()
    if (patch.description !== undefined) target.description = patch.description.trim()
    if ('valueId' in patch) target.valueId = patch.valueId || undefined
    if (patch.status !== undefined) target.status = patch.status
    if (patch.year !== undefined) target.year = patch.year
  }

  function deleteGoal(id: string) {
    goals.value = goals.value
      .filter((g) => g.id !== id)
      .map((g, idx) => ({ ...g, order: idx }))
  }

  function addMilestone(goalId: string, input: { quarter: Quarter; title: string; notes?: string }) {
    const goal = goals.value.find((g) => g.id === goalId)
    if (!goal) return
    const ms: Milestone = {
      id: createId('ms'),
      goalId,
      quarter: input.quarter,
      title: input.title.trim(),
      completed: false,
      notes: input.notes?.trim() || undefined,
    }
    goal.milestones.push(ms)
    return ms
  }

  function updateMilestone(
    goalId: string,
    milestoneId: string,
    patch: Partial<Pick<Milestone, 'title' | 'quarter' | 'notes'>>
  ) {
    const goal = goals.value.find((g) => g.id === goalId)
    const ms = goal?.milestones.find((m) => m.id === milestoneId)
    if (!ms) return
    if (patch.title !== undefined) ms.title = patch.title.trim()
    if (patch.quarter !== undefined) ms.quarter = patch.quarter
    if (patch.notes !== undefined) ms.notes = patch.notes?.trim() || undefined
  }

  function toggleMilestone(goalId: string, milestoneId: string, today: ISODate) {
    const goal = goals.value.find((g) => g.id === goalId)
    const ms = goal?.milestones.find((m) => m.id === milestoneId)
    if (!ms) return
    ms.completed = !ms.completed
    ms.completedAt = ms.completed ? today : undefined
  }

  function deleteMilestone(goalId: string, milestoneId: string) {
    const goal = goals.value.find((g) => g.id === goalId)
    if (!goal) return
    goal.milestones = goal.milestones.filter((m) => m.id !== milestoneId)
  }

  function hydrate(next: Goal[]) {
    goals.value = next
      .map((g, idx) => ({
        ...g,
        order: typeof g.order === 'number' ? g.order : idx,
        milestones: g.milestones.map((m) => ({ ...m })),
      }))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((g, idx) => ({ ...g, order: idx }))
  }

  return {
    goals,
    activeGoals,
    getGoalById,
    getGoalProgress,
    getMilestonesForQuarter,
    addGoal,
    updateGoal,
    moveGoal,
    deleteGoal,
    addMilestone,
    updateMilestone,
    toggleMilestone,
    deleteMilestone,
    hydrate,
  }
})
