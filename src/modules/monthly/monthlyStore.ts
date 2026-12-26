import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { MonthlyFocusItem, MonthlyPlan, MonthlyReview, YearMonth } from '@/types/domain'
import { createId } from '@/lib/utils'

export const useMonthlyStore = defineStore('monthly', () => {
  const monthlyPlans = ref<Record<YearMonth, MonthlyPlan>>({})
  const monthlyReviews = ref<Record<YearMonth, MonthlyReview>>({})

  function getPlan(month: YearMonth): MonthlyPlan {
    return (
      monthlyPlans.value[month] ?? {
        month,
        theme: '',
        intention: '',
        focusItems: [],
        updatedAt: '',
      }
    )
  }

  function ensurePlan(month: YearMonth): MonthlyPlan {
    if (!monthlyPlans.value[month]) {
      monthlyPlans.value[month] = {
        month,
        theme: '',
        intention: '',
        focusItems: [],
        updatedAt: new Date().toISOString(),
      }
    }
    return monthlyPlans.value[month]
  }

  function savePlanMeta(month: YearMonth, patch: Partial<Pick<MonthlyPlan, 'theme' | 'intention'>>) {
    const plan = ensurePlan(month)
    if (patch.theme !== undefined) plan.theme = patch.theme
    if (patch.intention !== undefined) plan.intention = patch.intention
    plan.updatedAt = new Date().toISOString()
  }

  function addFocusItem(
    month: YearMonth,
    input: { title: string; valueId?: string; goalId?: string }
  ) {
    const plan = ensurePlan(month)
    const item: MonthlyFocusItem = {
      id: createId('mf'),
      title: input.title.trim(),
      completed: false,
      valueId: input.valueId || undefined,
      goalId: input.goalId || undefined,
    }
    plan.focusItems.push(item)
    plan.updatedAt = new Date().toISOString()
    return item
  }

  function updateFocusItem(
    month: YearMonth,
    itemId: string,
    patch: Partial<Pick<MonthlyFocusItem, 'title' | 'valueId' | 'goalId'>>
  ) {
    const plan = monthlyPlans.value[month]
    const target = plan?.focusItems.find((f) => f.id === itemId)
    if (!target) return
    if (patch.title !== undefined) target.title = patch.title.trim()
    if ('goalId' in patch) target.goalId = patch.goalId || undefined
    if ('valueId' in patch) target.valueId = patch.valueId || undefined
    plan.updatedAt = new Date().toISOString()
  }

  function toggleFocusItem(month: YearMonth, itemId: string) {
    const plan = monthlyPlans.value[month]
    const target = plan?.focusItems.find((f) => f.id === itemId)
    if (!target) return
    target.completed = !target.completed
    plan.updatedAt = new Date().toISOString()
  }

  function moveFocusItem(month: YearMonth, itemId: string, direction: 'up' | 'down') {
    const plan = monthlyPlans.value[month]
    if (!plan) return
    const idx = plan.focusItems.findIndex((f) => f.id === itemId)
    if (idx === -1) return
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1
    if (swapIdx < 0 || swapIdx >= plan.focusItems.length) return
    const next = [...plan.focusItems]
    const tmp = next[idx]
    next[idx] = next[swapIdx]
    next[swapIdx] = tmp
    plan.focusItems = next
    plan.updatedAt = new Date().toISOString()
  }

  function deleteFocusItem(month: YearMonth, itemId: string) {
    const plan = monthlyPlans.value[month]
    if (!plan) return
    plan.focusItems = plan.focusItems.filter((f) => f.id !== itemId)
    plan.updatedAt = new Date().toISOString()
  }

  function getReview(month: YearMonth): MonthlyReview {
    return (
      monthlyReviews.value[month] ?? {
        month,
        valueScores: {},
        achievements: '',
        memorableMoments: '',
        challengesLessons: '',
        notesNextMonth: '',
        updatedAt: '',
      }
    )
  }

  function ensureReview(month: YearMonth): MonthlyReview {
    if (!monthlyReviews.value[month]) {
      monthlyReviews.value[month] = {
        month,
        valueScores: {},
        achievements: '',
        memorableMoments: '',
        challengesLessons: '',
        notesNextMonth: '',
        updatedAt: new Date().toISOString(),
      }
    }
    return monthlyReviews.value[month]
  }

  function setValueScore(month: YearMonth, valueId: string, score: number) {
    const review = ensureReview(month)
    review.valueScores[valueId] = Math.max(1, Math.min(10, Math.round(score)))
    review.updatedAt = new Date().toISOString()
  }

  function saveReviewPrompts(
    month: YearMonth,
    patch: Partial<
      Pick<MonthlyReview, 'achievements' | 'memorableMoments' | 'challengesLessons' | 'notesNextMonth'>
    >
  ) {
    const review = ensureReview(month)
    Object.assign(review, patch)
    review.updatedAt = new Date().toISOString()
  }

  function hydrate(next: {
    monthlyPlans: Record<YearMonth, MonthlyPlan>
    monthlyReviews: Record<YearMonth, MonthlyReview>
  }) {
    monthlyPlans.value = Object.fromEntries(
      Object.entries(next.monthlyPlans).map(([k, v]) => [
        k,
        { ...v, focusItems: v.focusItems.map((f) => ({ ...f })) },
      ])
    )
    monthlyReviews.value = Object.fromEntries(
      Object.entries(next.monthlyReviews).map(([k, v]) => [
        k,
        { ...v, valueScores: { ...v.valueScores } },
      ])
    )
  }

  return {
    monthlyPlans,
    monthlyReviews,
    getPlan,
    savePlanMeta,
    addFocusItem,
    updateFocusItem,
    moveFocusItem,
    toggleFocusItem,
    deleteFocusItem,
    getReview,
    setValueScore,
    saveReviewPrompts,
    hydrate,
  }
})
