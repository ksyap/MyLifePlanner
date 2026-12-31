import {
  CURRENT_SCHEMA_VERSION,
  type PlannerDataSnapshot,
} from '@/types/domain'
import { createSeedSnapshot } from '@/services/seedData'
import { deepClone } from '@/lib/utils'

const STORAGE_KEY = 'my_2027_life_planner_v1'

export interface ImportValidationResult {
  valid: boolean
  data?: PlannerDataSnapshot
  error?: string
}

/**
 * Repository interface so a future Cloudflare Worker + D1 API
 * can replace LocalStorageRepository without touching Pinia stores or UI components.
 */
export interface PlannerRepository {
  load(): PlannerDataSnapshot
  save(snapshot: PlannerDataSnapshot): void
  reset(): PlannerDataSnapshot
  exportToJson(snapshot: PlannerDataSnapshot): string
  validateImportJson(rawJson: string): ImportValidationResult
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function migrateAndSanitize(raw: unknown): PlannerDataSnapshot | null {
  if (!isRecord(raw)) return null
  if (typeof raw.schemaVersion !== 'number') return null

  const seed = createSeedSnapshot()

  // Require core collections to be valid arrays/objects so corrupted payloads fail safely
  if (
    !Array.isArray(raw.values) ||
    !Array.isArray(raw.goals) ||
    !Array.isArray(raw.habits) ||
    !Array.isArray(raw.habitLogs) ||
    !Array.isArray(raw.actions)
  ) {
    return null
  }

  const incomingSettings = isRecord(raw.settings) ? raw.settings : {}
  const incomingWidgets = isRecord(incomingSettings.dashboardWidgets)
    ? incomingSettings.dashboardWidgets
    : {}

  const merged: PlannerDataSnapshot = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    settings: {
      theme:
        incomingSettings.theme === 'light' ||
        incomingSettings.theme === 'dark' ||
        incomingSettings.theme === 'system'
          ? incomingSettings.theme
          : seed.settings.theme,
      styleTheme:
        incomingSettings.styleTheme === 'clean' || incomingSettings.styleTheme === 'cute'
          ? incomingSettings.styleTheme
          : seed.settings.styleTheme,
      textSize:
        incomingSettings.textSize === 'normal' ||
        incomingSettings.textSize === 'large' ||
        incomingSettings.textSize === 'xlarge'
          ? incomingSettings.textSize
          : seed.settings.textSize,
      dateMode:
        incomingSettings.dateMode === 'demo' || incomingSettings.dateMode === 'actual'
          ? incomingSettings.dateMode
          : seed.settings.dateMode,
      demoDate:
        typeof incomingSettings.demoDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(incomingSettings.demoDate)
          ? incomingSettings.demoDate
          : seed.settings.demoDate,
      affirmations: Array.isArray(incomingSettings.affirmations)
        ? incomingSettings.affirmations.filter((a): a is string => typeof a === 'string')
        : seed.settings.affirmations,
      dashboardWidgets: {
        showSchedule:
          typeof incomingWidgets.showSchedule === 'boolean'
            ? incomingWidgets.showSchedule
            : seed.settings.dashboardWidgets.showSchedule,
        showHabits:
          typeof incomingWidgets.showHabits === 'boolean'
            ? incomingWidgets.showHabits
            : seed.settings.dashboardWidgets.showHabits,
        showPomodoro:
          typeof incomingWidgets.showPomodoro === 'boolean'
            ? incomingWidgets.showPomodoro
            : seed.settings.dashboardWidgets.showPomodoro,
        showCurrentlyReading:
          typeof incomingWidgets.showCurrentlyReading === 'boolean'
            ? incomingWidgets.showCurrentlyReading
            : seed.settings.dashboardWidgets.showCurrentlyReading,
        showGoalsSummary:
          typeof incomingWidgets.showGoalsSummary === 'boolean'
            ? incomingWidgets.showGoalsSummary
            : seed.settings.dashboardWidgets.showGoalsSummary,
        showFinanceSummary:
          typeof incomingWidgets.showFinanceSummary === 'boolean'
            ? incomingWidgets.showFinanceSummary
            : seed.settings.dashboardWidgets.showFinanceSummary,
      },
      showHolidaysOnCalendar:
        typeof incomingSettings.showHolidaysOnCalendar === 'boolean'
          ? incomingSettings.showHolidaysOnCalendar
          : seed.settings.showHolidaysOnCalendar,
    },
    values: deepClone(raw.values as PlannerDataSnapshot['values']),
    goals: deepClone(raw.goals as PlannerDataSnapshot['goals']),
    habits: deepClone(raw.habits as PlannerDataSnapshot['habits']),
    habitLogs: deepClone(raw.habitLogs as PlannerDataSnapshot['habitLogs']),
    routines: Array.isArray(raw.routines)
      ? deepClone(raw.routines as PlannerDataSnapshot['routines'])
      : [],
    actions: deepClone(raw.actions as PlannerDataSnapshot['actions']),
    dailyPriorities: Array.isArray(raw.dailyPriorities)
      ? deepClone(raw.dailyPriorities as PlannerDataSnapshot['dailyPriorities'])
      : [],
    scheduleBlocks: Array.isArray(raw.scheduleBlocks)
      ? deepClone(raw.scheduleBlocks as PlannerDataSnapshot['scheduleBlocks'])
      : [],
    dailyReviews: isRecord(raw.dailyReviews)
      ? deepClone(raw.dailyReviews as PlannerDataSnapshot['dailyReviews'])
      : {},
    weeklyPlans: isRecord(raw.weeklyPlans)
      ? deepClone(raw.weeklyPlans as PlannerDataSnapshot['weeklyPlans'])
      : {},
    weeklyReviews: isRecord(raw.weeklyReviews)
      ? deepClone(raw.weeklyReviews as PlannerDataSnapshot['weeklyReviews'])
      : {},
    monthlyPlans: isRecord(raw.monthlyPlans)
      ? deepClone(raw.monthlyPlans as PlannerDataSnapshot['monthlyPlans'])
      : {},
    monthlyReviews: isRecord(raw.monthlyReviews)
      ? deepClone(raw.monthlyReviews as PlannerDataSnapshot['monthlyReviews'])
      : {},
    journalEntries: Array.isArray(raw.journalEntries)
      ? deepClone(raw.journalEntries as PlannerDataSnapshot['journalEntries'])
      : [],
    calendarEvents: Array.isArray(raw.calendarEvents)
      ? deepClone(raw.calendarEvents as PlannerDataSnapshot['calendarEvents'])
      : [],
    publicHolidays: Array.isArray(raw.publicHolidays)
      ? deepClone(raw.publicHolidays as PlannerDataSnapshot['publicHolidays'])
      : seed.publicHolidays,
    transactions: Array.isArray(raw.transactions)
      ? deepClone(raw.transactions as PlannerDataSnapshot['transactions'])
      : [],
    budgets: Array.isArray(raw.budgets)
      ? deepClone(raw.budgets as PlannerDataSnapshot['budgets'])
      : seed.budgets,
    books: Array.isArray(raw.books)
      ? deepClone(raw.books as NonNullable<PlannerDataSnapshot['books']>)
      : [],
  }

  return merged
}

export class LocalStoragePlannerRepository implements PlannerRepository {
  load(): PlannerDataSnapshot {
    try {
      const rawText = window.localStorage.getItem(STORAGE_KEY)
      if (!rawText) {
        const seed = createSeedSnapshot()
        this.save(seed)
        return seed
      }
      const parsed: unknown = JSON.parse(rawText)
      const sanitized = migrateAndSanitize(parsed)
      if (!sanitized) {
        const seed = createSeedSnapshot()
        this.save(seed)
        return seed
      }
      return sanitized
    } catch {
      const seed = createSeedSnapshot()
      this.save(seed)
      return seed
    }
  }

  save(snapshot: PlannerDataSnapshot): void {
    try {
      const payload: PlannerDataSnapshot = {
        ...snapshot,
        schemaVersion: CURRENT_SCHEMA_VERSION,
      }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch (err) {
      console.error('Failed to persist planner state to localStorage:', err)
    }
  }

  reset(): PlannerDataSnapshot {
    const seed = createSeedSnapshot()
    this.save(seed)
    return seed
  }

  exportToJson(snapshot: PlannerDataSnapshot): string {
    const payload: PlannerDataSnapshot = {
      ...snapshot,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
    }
    return JSON.stringify(payload, null, 2)
  }

  validateImportJson(rawJson: string): ImportValidationResult {
    try {
      const parsed: unknown = JSON.parse(rawJson)
      if (!isRecord(parsed)) {
        return { valid: false, error: 'The file does not contain a valid JSON object.' }
      }
      if (typeof parsed.schemaVersion !== 'number') {
        return { valid: false, error: 'Missing schemaVersion field. Please choose a valid planner backup.' }
      }
      if (parsed.schemaVersion > CURRENT_SCHEMA_VERSION) {
        return {
          valid: false,
          error: `This backup uses schema v${parsed.schemaVersion}, which is newer than this app supports.`,
        }
      }
      const sanitized = migrateAndSanitize(parsed)
      if (!sanitized) {
        return {
          valid: false,
          error: 'Required planner sections (values, goals, habits, actions) are missing or malformed.',
        }
      }
      return { valid: true, data: sanitized }
    } catch {
      return { valid: false, error: 'Could not parse JSON file. Please verify the file is valid JSON.' }
    }
  }
}

export const plannerRepository: PlannerRepository = new LocalStoragePlannerRepository()
