export type ISODate = string // Local calendar date YYYY-MM-DD (never UTC shifted)
export type YearMonth = string // YYYY-MM

export type CoreValueColorKey =
  | 'sage'
  | 'slate'
  | 'sand'
  | 'terracotta'
  | 'moss'
  | 'lavender'
  | 'clay'
  | 'mist'

export interface CoreValue {
  id: string
  name: string
  description: string
  color: CoreValueColorKey
  order: number
  archived: boolean
  createdAt: ISODate
}

export type GoalStatus = 'planned' | 'active' | 'completed' | 'paused'
export type Quarter = 'Q1' | 'Q2' | 'Q3' | 'Q4'

export interface Milestone {
  id: string
  goalId: string
  quarter: Quarter
  title: string
  completed: boolean
  completedAt?: ISODate
  notes?: string
}

export interface Goal {
  id: string
  year: number
  title: string
  description: string
  valueId?: string
  status: GoalStatus
  order?: number
  milestones: Milestone[]
  createdAt: ISODate
}

export type HabitFrequency = 'daily' | 'weekdays' | 'weekends' | 'custom'
/** ISO weekday: 1 = Monday ... 7 = Sunday */
export type WeekdayNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7

export interface Habit {
  id: string
  title: string
  valueId?: string
  goalId?: string
  fullTarget: string
  mvdLabel: string
  frequency: HabitFrequency
  customDays?: WeekdayNumber[]
  /** Optional HH:mm preferred start time (30-min increments) to auto-show in Gentle Schedule */
  preferredTime?: string
  /** Optional duration in minutes (default 30 when preferredTime is set) */
  durationMinutes?: number
  archived: boolean
  order: number
  createdAt: ISODate
}

export interface Routine {
  id: string
  title: string
  /** HH:mm in 30-minute increments from 06:00 to 23:30 */
  startTime: string
  /** Duration in minutes (multiples of 30) */
  durationMinutes: number
  frequency: HabitFrequency
  customDays?: WeekdayNumber[]
  valueId?: string
  notes?: string
  archived: boolean
  createdAt: ISODate
}

export type HabitStatus = 'empty' | 'mvd' | 'completed'

export interface HabitLog {
  id: string
  habitId: string
  date: ISODate
  status: HabitStatus
}

export type ActionBucket = 'today' | 'week' | 'someday'
export type ActionPriority = 'low' | 'medium' | 'high'

export interface ActionItem {
  id: string
  title: string
  notes?: string
  priority: ActionPriority
  bucket: ActionBucket
  pinnedToday?: boolean
  dueDate?: ISODate
  completed: boolean
  completedAt?: ISODate
  valueId?: string
  goalId?: string
  milestoneId?: string
  createdAt: ISODate
}

export interface DailyPriority {
  id: string
  date: ISODate
  title: string
  completed: boolean
  valueId?: string
  order: number
}

export interface ScheduleBlock {
  id: string
  date: ISODate
  /** HH:mm in 30-minute increments from 06:00 to 23:30 */
  startTime: string
  /** Duration in minutes (multiples of 30) */
  durationMinutes: number
  label: string
  valueId?: string
  linkedActionId?: string
  linkedHabitId?: string
  linkedRoutineId?: string
  notes?: string
}

export interface DailyReview {
  date: ISODate
  peaceRating: number | null // 1..5
  winPrompt: string
  frictionPrompt: string
  tomorrowFocus: string
  updatedAt: string
}

export interface WeeklyPriority {
  id: string
  title: string
  completed: boolean
  pinned?: boolean
  valueId?: string
  goalId?: string
  milestoneId?: string
  actionId?: string
}

export interface WeeklyPlan {
  /** Monday ISO date YYYY-MM-DD */
  weekStart: ISODate
  intention: string
  priorities: WeeklyPriority[]
  updatedAt: string
}

export interface WeeklyReview {
  weekStart: ISODate
  effortlessPrompt: string
  stressPrompt: string
  carryForwardPrompt: string
  updatedAt: string
}

export interface MonthlyFocusItem {
  id: string
  title: string
  completed: boolean
  valueId?: string
  goalId?: string
}

export interface MonthlyPlan {
  month: YearMonth
  theme: string
  intention: string
  focusItems: MonthlyFocusItem[]
  updatedAt: string
}

export interface MonthlyReview {
  month: YearMonth
  /** Map of valueId -> alignment score 1..10 */
  valueScores: Record<string, number>
  achievements: string
  memorableMoments: string
  challengesLessons: string
  notesNextMonth: string
  updatedAt: string
}

export type JournalMood = 'Calm' | 'Grateful' | 'Energized' | 'Reflective' | 'Tired'

export interface JournalEntry {
  id: string
  date: ISODate
  title: string
  content: string
  gratitude: string
  mood: JournalMood
  tags: string[]
  valueId?: string
  updatedAt: string
}

export type CalendarCategory = 'Personal' | 'Family' | 'Health' | 'Learning' | 'Travel'

export interface CalendarEvent {
  id: string
  title: string
  date: ISODate
  endDate?: ISODate
  allDay: boolean
  startTime?: string
  endTime?: string
  category: CalendarCategory
  notes?: string
}

export interface PublicHoliday {
  id: string
  date: ISODate
  name: string
  region?: string
  enabled: boolean
}

export type TransactionType = 'income' | 'expense'

export interface FinanceTransaction {
  id: string
  date: ISODate
  type: TransactionType
  category: string
  /** Amount stored in integer sen (RM 1.00 = 100 sen) */
  amountSen: number
  description: string
  notes?: string
}

export interface FinanceBudget {
  category: string
  /** Monthly budget in integer sen */
  limitSen: number
}

export type BookStatus = 'reading' | 'want_to_read' | 'finished' | 'paused'
export type BookFormat = 'physical' | 'ebook' | 'audiobook'

export interface Book {
  id: string
  title: string
  author: string
  status: BookStatus
  format?: BookFormat
  /** External image URL or compressed data:image/... thumbnail */
  coverUrl?: string
  currentPage?: number
  totalPages?: number
  rating?: number // 1..5
  startedAt?: ISODate
  finishedAt?: ISODate
  notes?: string
  valueId?: string
  createdAt: ISODate
  updatedAt: string
}

export type ThemePreference = 'light' | 'dark' | 'system'
export type StyleTheme = 'clean' | 'cute'
export type TextSizePreference = 'normal' | 'large' | 'xlarge'
export type DateMode = 'demo' | 'actual'

export interface DashboardWidgetSettings {
  showSchedule: boolean
  showHabits: boolean
  showPomodoro: boolean
  showCurrentlyReading: boolean
  showGoalsSummary: boolean
  showFinanceSummary: boolean
}

export interface AppSettings {
  theme: ThemePreference
  styleTheme: StyleTheme
  textSize: TextSizePreference
  dateMode: DateMode
  demoDate: ISODate
  affirmations: string[]
  dashboardWidgets: DashboardWidgetSettings
  showHolidaysOnCalendar: boolean
}

export const CURRENT_SCHEMA_VERSION = 1

export interface PlannerDataSnapshot {
  schemaVersion: number
  exportedAt?: string
  settings: AppSettings
  values: CoreValue[]
  goals: Goal[]
  habits: Habit[]
  habitLogs: HabitLog[]
  routines: Routine[]
  actions: ActionItem[]
  dailyPriorities: DailyPriority[]
  scheduleBlocks: ScheduleBlock[]
  dailyReviews: Record<ISODate, DailyReview>
  weeklyPlans: Record<ISODate, WeeklyPlan>
  weeklyReviews: Record<ISODate, WeeklyReview>
  monthlyPlans: Record<YearMonth, MonthlyPlan>
  monthlyReviews: Record<YearMonth, MonthlyReview>
  journalEntries: JournalEntry[]
  calendarEvents: CalendarEvent[]
  publicHolidays: PublicHoliday[]
  transactions: FinanceTransaction[]
  budgets: FinanceBudget[]
  books?: Book[]
}
