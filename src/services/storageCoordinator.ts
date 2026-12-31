import { ref } from 'vue'
import { CURRENT_SCHEMA_VERSION, type PlannerDataSnapshot } from '@/types/domain'
import { plannerRepository, type ImportValidationResult } from '@/services/repository'
import { createSeedSnapshot } from '@/services/seedData'
import { useAppStore } from '@/stores/appStore'
import { useAuthStore } from '@/stores/authStore'
import { useValuesStore } from '@/modules/values/valuesStore'
import { useGoalsStore } from '@/modules/goals/goalsStore'
import { useHabitsStore } from '@/modules/habits/habitsStore'
import { useRoutinesStore } from '@/modules/routines/routinesStore'
import { useTodayStore } from '@/modules/today/todayStore'
import { useWeeklyStore } from '@/modules/weekly/weeklyStore'
import { useMonthlyStore } from '@/modules/monthly/monthlyStore'
import { useJournalStore } from '@/modules/journal/journalStore'
import { useCalendarStore } from '@/modules/calendar/calendarStore'
import { useFinanceStore } from '@/modules/finance/financeStore'
import { useBooksStore } from '@/modules/books/booksStore'

export type CloudSyncState = 'idle' | 'loading' | 'saving' | 'saved' | 'error'

export const cloudSyncState = ref<CloudSyncState>('idle')
export const cloudLastSyncedAt = ref<string | null>(null)
export const cloudSyncError = ref<string | null>(null)

let isHydrating = false
let subscriptionsAttached = false
let cloudHydrated = false
let saveTimer: number | undefined
let pendingSave = false

const LOCAL_STORAGE_KEY = 'my_2027_life_planner_v1'

function collectSnapshot(): PlannerDataSnapshot {
  const appStore = useAppStore()
  const valuesStore = useValuesStore()
  const goalsStore = useGoalsStore()
  const habitsStore = useHabitsStore()
  const routinesStore = useRoutinesStore()
  const todayStore = useTodayStore()
  const weeklyStore = useWeeklyStore()
  const monthlyStore = useMonthlyStore()
  const journalStore = useJournalStore()
  const calendarStore = useCalendarStore()
  const financeStore = useFinanceStore()
  const booksStore = useBooksStore()

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    settings: appStore.settings,
    values: valuesStore.values,
    goals: goalsStore.goals,
    habits: habitsStore.habits,
    habitLogs: habitsStore.habitLogs,
    routines: routinesStore.routines,
    actions: habitsStore.actions,
    dailyPriorities: todayStore.dailyPriorities,
    scheduleBlocks: todayStore.scheduleBlocks,
    dailyReviews: todayStore.dailyReviews,
    weeklyPlans: weeklyStore.weeklyPlans,
    weeklyReviews: weeklyStore.weeklyReviews,
    monthlyPlans: monthlyStore.monthlyPlans,
    monthlyReviews: monthlyStore.monthlyReviews,
    journalEntries: journalStore.entries,
    calendarEvents: calendarStore.events,
    publicHolidays: calendarStore.publicHolidays,
    transactions: financeStore.transactions,
    budgets: financeStore.budgets,
    books: booksStore.books,
  }
}

function hydrateAllStores(snapshot: PlannerDataSnapshot) {
  isHydrating = true
  try {
    useAppStore().hydrate(snapshot.settings)
    useValuesStore().hydrate(snapshot.values)
    useGoalsStore().hydrate(snapshot.goals)
    useHabitsStore().hydrate({
      habits: snapshot.habits,
      habitLogs: snapshot.habitLogs,
      actions: snapshot.actions,
    })
    useRoutinesStore().hydrate(snapshot.routines ?? [])
    useTodayStore().hydrate({
      dailyPriorities: snapshot.dailyPriorities,
      scheduleBlocks: snapshot.scheduleBlocks,
      dailyReviews: snapshot.dailyReviews,
    })
    useWeeklyStore().hydrate({
      weeklyPlans: snapshot.weeklyPlans,
      weeklyReviews: snapshot.weeklyReviews,
    })
    useMonthlyStore().hydrate({
      monthlyPlans: snapshot.monthlyPlans,
      monthlyReviews: snapshot.monthlyReviews,
    })
    useJournalStore().hydrate(snapshot.journalEntries)
    useCalendarStore().hydrate({
      calendarEvents: snapshot.calendarEvents,
      publicHolidays: snapshot.publicHolidays,
    })
    useFinanceStore().hydrate({
      transactions: snapshot.transactions,
      budgets: snapshot.budgets,
    })
    useBooksStore().hydrate(snapshot.books ?? [])
  } finally {
    isHydrating = false
  }
}

async function pushSnapshotToCloud(snapshot: PlannerDataSnapshot): Promise<boolean> {
  const authStore = useAuthStore()
  if (!authStore.authenticated) return false

  cloudSyncState.value = 'saving'
  cloudSyncError.value = null
  try {
    const res = await fetch('/api/planner/snapshot', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(snapshot),
    })

    if (res.status === 401) {
      authStore.markUnauthenticated()
      cloudSyncState.value = 'error'
      cloudSyncError.value = 'Session expired. Please sign in again.'
      return false
    }

    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string }
      cloudSyncState.value = 'error'
      cloudSyncError.value = err.error ?? 'Failed to save to cloud database.'
      return false
    }

    const result = (await res.json()) as { ok: boolean; updatedAt?: string }
    cloudSyncState.value = 'saved'
    cloudLastSyncedAt.value = result.updatedAt ?? new Date().toISOString()
    pendingSave = false
    return true
  } catch {
    cloudSyncState.value = 'error'
    cloudSyncError.value = 'Offline or unable to reach cloud server.'
    return false
  }
}

function scheduleCloudSave() {
  pendingSave = true
  if (saveTimer !== undefined) {
    window.clearTimeout(saveTimer)
  }
  saveTimer = window.setTimeout(() => {
    saveTimer = undefined
    const snapshot = collectSnapshot()
    plannerRepository.save(snapshot)
    void pushSnapshotToCloud(snapshot)
  }, 500)
}

export async function flushCloudSave(): Promise<void> {
  if (saveTimer !== undefined) {
    window.clearTimeout(saveTimer)
    saveTimer = undefined
  }
  if (!pendingSave) return
  const snapshot = collectSnapshot()
  plannerRepository.save(snapshot)
  await pushSnapshotToCloud(snapshot)
}

function attachStoreSubscriptions() {
  if (subscriptionsAttached) return
  subscriptionsAttached = true

  const stores = [
    useAppStore(),
    useValuesStore(),
    useGoalsStore(),
    useHabitsStore(),
    useRoutinesStore(),
    useTodayStore(),
    useWeeklyStore(),
    useMonthlyStore(),
    useJournalStore(),
    useCalendarStore(),
    useFinanceStore(),
    useBooksStore(),
  ]

  for (const store of stores) {
    store.$subscribe(() => {
      if (isHydrating) return
      const snapshot = collectSnapshot()
      plannerRepository.save(snapshot)
      scheduleCloudSave()
    })
  }

  if (typeof window !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden' && pendingSave) {
        void flushCloudSave()
      }
    })
  }
}

function hasExistingLocalPrototypeData(): PlannerDataSnapshot | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY)
    if (!raw) return null
    const validated = plannerRepository.validateImportJson(raw)
    return validated.valid && validated.data ? validated.data : null
  } catch {
    return null
  }
}

export function initPlannerPersistence() {
  // Apply cached theme/textSize immediately so Login page matches user preferences
  try {
    const cached = hasExistingLocalPrototypeData()
    if (cached) {
      useAppStore().hydrate(cached.settings)
    } else {
      useAppStore().hydrate(createSeedSnapshot().settings)
    }
  } catch {
    // ignore
  }
  attachStoreSubscriptions()
}

export async function ensureCloudHydrated(force = false): Promise<boolean> {
  if (cloudHydrated && !force) return true

  const authStore = useAuthStore()
  if (!authStore.authenticated) return false

  attachStoreSubscriptions()
  cloudSyncState.value = 'loading'
  cloudSyncError.value = null

  try {
    const res = await fetch('/api/planner/snapshot', {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    })

    if (res.status === 401) {
      authStore.markUnauthenticated()
      cloudSyncState.value = 'idle'
      return false
    }

    if (!res.ok) {
      throw new Error('Failed to load cloud data')
    }

    const payload = (await res.json()) as {
      initialized: boolean
      updatedAt?: string
      data?: PlannerDataSnapshot | null
    }

    if (payload.initialized && payload.data) {
      // Sanitize via repository validator to guarantee forward-compatible defaults
      const sanitized = plannerRepository.validateImportJson(JSON.stringify(payload.data))
      const snapshot = sanitized.valid && sanitized.data ? sanitized.data : payload.data
      hydrateAllStores(snapshot)
      plannerRepository.save(snapshot)
      cloudLastSyncedAt.value = payload.updatedAt ?? new Date().toISOString()
      cloudSyncState.value = 'saved'
      cloudHydrated = true
      return true
    }

    // First time signing into an empty cloud database:
    // Migrate existing browser localStorage data if present, otherwise seed 2027 demo data
    const initialSnapshot = hasExistingLocalPrototypeData() ?? createSeedSnapshot()
    hydrateAllStores(initialSnapshot)
    plannerRepository.save(initialSnapshot)
    await pushSnapshotToCloud(initialSnapshot)
    cloudHydrated = true
    return true
  } catch {
    // Fall back to local cache so UI still opens gracefully if temporarily offline
    const fallback = plannerRepository.load()
    hydrateAllStores(fallback)
    cloudSyncState.value = 'error'
    cloudSyncError.value = 'Could not reach cloud database — showing local cache.'
    cloudHydrated = true
    return false
  }
}

export function resetCloudHydrationState() {
  cloudHydrated = false
  pendingSave = false
  if (saveTimer !== undefined) {
    window.clearTimeout(saveTimer)
    saveTimer = undefined
  }
  cloudSyncState.value = 'idle'
  cloudSyncError.value = null
}

export function exportPlannerDataJson(): string {
  return plannerRepository.exportToJson(collectSnapshot())
}

export function validatePlannerImport(rawJson: string): ImportValidationResult {
  return plannerRepository.validateImportJson(rawJson)
}

export async function applyImportedPlannerData(snapshot: PlannerDataSnapshot): Promise<void> {
  hydrateAllStores(snapshot)
  plannerRepository.save(snapshot)
  await pushSnapshotToCloud(snapshot)
}

export async function resetPlannerToDemoData(): Promise<void> {
  const seed = plannerRepository.reset()
  hydrateAllStores(seed)
  await pushSnapshotToCloud(seed)
}
