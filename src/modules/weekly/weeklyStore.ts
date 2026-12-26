import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { ISODate, WeeklyPlan, WeeklyPriority, WeeklyReview } from '@/types/domain'
import { createId } from '@/lib/utils'

export const useWeeklyStore = defineStore('weekly', () => {
  const weeklyPlans = ref<Record<ISODate, WeeklyPlan>>({})
  const weeklyReviews = ref<Record<ISODate, WeeklyReview>>({})

  function getPlan(weekStart: ISODate): WeeklyPlan {
    return (
      weeklyPlans.value[weekStart] ?? {
        weekStart,
        intention: '',
        priorities: [],
        updatedAt: '',
      }
    )
  }

  function ensurePlan(weekStart: ISODate): WeeklyPlan {
    if (!weeklyPlans.value[weekStart]) {
      weeklyPlans.value[weekStart] = {
        weekStart,
        intention: '',
        priorities: [],
        updatedAt: new Date().toISOString(),
      }
    }
    return weeklyPlans.value[weekStart]
  }

  function setIntention(weekStart: ISODate, intention: string) {
    const plan = ensurePlan(weekStart)
    plan.intention = intention
    plan.updatedAt = new Date().toISOString()
  }

  function addPriority(
    weekStart: ISODate,
    input: {
      title: string
      pinned?: boolean
      valueId?: string
      goalId?: string
      milestoneId?: string
      actionId?: string
    }
  ) {
    const plan = ensurePlan(weekStart)
    const item: WeeklyPriority = {
      id: createId('wp'),
      title: input.title.trim(),
      completed: false,
      pinned: input.pinned ?? false,
      valueId: input.valueId || undefined,
      goalId: input.goalId || undefined,
      milestoneId: input.milestoneId || undefined,
      actionId: input.actionId || undefined,
    }
    plan.priorities.push(item)
    plan.updatedAt = new Date().toISOString()
    return item
  }

  function togglePinPriority(
    weekStart: ISODate,
    priorityId: string
  ): { ok: boolean; pinned: boolean } {
    const plan = weeklyPlans.value[weekStart]
    const target = plan?.priorities.find((p) => p.id === priorityId)
    if (!target) return { ok: false, pinned: false }

    if (target.pinned) {
      target.pinned = false
      plan.updatedAt = new Date().toISOString()
      return { ok: true, pinned: false }
    }

    const activePinnedCount = plan.priorities.filter((p) => p.pinned && !p.completed).length
    if (activePinnedCount >= 3) {
      return { ok: false, pinned: false }
    }

    target.pinned = true
    plan.updatedAt = new Date().toISOString()
    return { ok: true, pinned: true }
  }

  function togglePriority(weekStart: ISODate, priorityId: string) {
    const plan = weeklyPlans.value[weekStart]
    const target = plan?.priorities.find((p) => p.id === priorityId)
    if (!target) return
    target.completed = !target.completed
    plan.updatedAt = new Date().toISOString()
  }

  function updatePriority(
    weekStart: ISODate,
    priorityId: string,
    patch: Partial<Pick<WeeklyPriority, 'title' | 'valueId' | 'goalId' | 'milestoneId' | 'actionId'>>
  ) {
    const plan = weeklyPlans.value[weekStart]
    const target = plan?.priorities.find((p) => p.id === priorityId)
    if (!target) return
    if (patch.title !== undefined) target.title = patch.title.trim()
    if ('valueId' in patch) target.valueId = patch.valueId || undefined
    if ('goalId' in patch) target.goalId = patch.goalId || undefined
    if ('milestoneId' in patch) target.milestoneId = patch.milestoneId || undefined
    if ('actionId' in patch) target.actionId = patch.actionId || undefined
    plan.updatedAt = new Date().toISOString()
  }

  function movePriority(
    weekStart: ISODate,
    priorityId: string,
    direction: 'up' | 'down',
    groupIds?: string[]
  ) {
    const plan = weeklyPlans.value[weekStart]
    if (!plan) return
    const listIds = groupIds ?? plan.priorities.map((p) => p.id)
    const groupIdx = listIds.indexOf(priorityId)
    if (groupIdx === -1) return
    const swapGroupIdx = direction === 'up' ? groupIdx - 1 : groupIdx + 1
    if (swapGroupIdx < 0 || swapGroupIdx >= listIds.length) return

    const targetId = listIds[swapGroupIdx]
    const idxA = plan.priorities.findIndex((p) => p.id === priorityId)
    const idxB = plan.priorities.findIndex((p) => p.id === targetId)
    if (idxA === -1 || idxB === -1) return

    const next = [...plan.priorities]
    const tmp = next[idxA]
    next[idxA] = next[idxB]
    next[idxB] = tmp
    plan.priorities = next
    plan.updatedAt = new Date().toISOString()
  }

  function deletePriority(weekStart: ISODate, priorityId: string) {
    const plan = weeklyPlans.value[weekStart]
    if (!plan) return
    plan.priorities = plan.priorities.filter((p) => p.id !== priorityId)
    plan.updatedAt = new Date().toISOString()
  }

  function getReview(weekStart: ISODate): WeeklyReview {
    return (
      weeklyReviews.value[weekStart] ?? {
        weekStart,
        effortlessPrompt: '',
        stressPrompt: '',
        carryForwardPrompt: '',
        updatedAt: '',
      }
    )
  }

  function saveReview(
    weekStart: ISODate,
    patch: Partial<Pick<WeeklyReview, 'effortlessPrompt' | 'stressPrompt' | 'carryForwardPrompt'>>
  ) {
    const current = getReview(weekStart)
    weeklyReviews.value[weekStart] = {
      ...current,
      ...patch,
      weekStart,
      updatedAt: new Date().toISOString(),
    }
  }

  function hydrate(next: {
    weeklyPlans: Record<ISODate, WeeklyPlan>
    weeklyReviews: Record<ISODate, WeeklyReview>
  }) {
    weeklyPlans.value = Object.fromEntries(
      Object.entries(next.weeklyPlans).map(([k, v]) => [
        k,
        { ...v, priorities: v.priorities.map((p) => ({ ...p })) },
      ])
    )
    weeklyReviews.value = Object.fromEntries(
      Object.entries(next.weeklyReviews).map(([k, v]) => [k, { ...v }])
    )
  }

  return {
    weeklyPlans,
    weeklyReviews,
    getPlan,
    setIntention,
    addPriority,
    togglePriority,
    togglePinPriority,
    updatePriority,
    movePriority,
    deletePriority,
    getReview,
    saveReview,
    hydrate,
  }
})
