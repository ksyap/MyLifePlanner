import { z } from 'zod'

export const setupSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2, 'Username must be at least 2 characters')
    .max(64, 'Username must be 64 characters or fewer'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
})

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
})

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .max(128, 'New password is too long'),
})

const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const yearMonthSchema = z.string().regex(/^\d{4}-\d{2}$/)
const colorKeySchema = z.enum([
  'sage',
  'slate',
  'sand',
  'terracotta',
  'moss',
  'lavender',
  'clay',
  'mist',
])
const weekdaySchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
  z.literal(7),
])
const frequencySchema = z.enum(['daily', 'weekdays', 'weekends', 'custom'])

const dashboardWidgetsSchema = z.object({
  showSchedule: z.boolean(),
  showHabits: z.boolean(),
  showPomodoro: z.boolean().default(true),
  showCurrentlyReading: z.boolean().default(true),
  showGoalsSummary: z.boolean(),
  showFinanceSummary: z.boolean(),
})

const appSettingsSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']),
  styleTheme: z.enum(['clean', 'cute']),
  textSize: z.enum(['normal', 'large', 'xlarge']),
  dateMode: z.enum(['demo', 'actual']),
  demoDate: isoDateSchema,
  affirmations: z.array(z.string()),
  dashboardWidgets: dashboardWidgetsSchema,
  showHolidaysOnCalendar: z.boolean(),
})

const coreValueSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  description: z.string(),
  color: colorKeySchema,
  order: z.number().int(),
  archived: z.boolean(),
  createdAt: isoDateSchema,
})

const milestoneSchema = z.object({
  id: z.string().min(1),
  goalId: z.string().min(1),
  quarter: z.enum(['Q1', 'Q2', 'Q3', 'Q4']),
  title: z.string(),
  completed: z.boolean(),
  completedAt: isoDateSchema.optional(),
  notes: z.string().optional(),
})

const goalSchema = z.object({
  id: z.string().min(1),
  year: z.number().int(),
  title: z.string(),
  description: z.string(),
  valueId: z.string().optional(),
  status: z.enum(['planned', 'active', 'completed', 'paused']),
  order: z.number().int().optional(),
  milestones: z.array(milestoneSchema),
  createdAt: isoDateSchema,
})

const habitSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  valueId: z.string().optional(),
  goalId: z.string().optional(),
  fullTarget: z.string(),
  mvdLabel: z.string(),
  frequency: frequencySchema,
  customDays: z.array(weekdaySchema).optional(),
  preferredTime: z.string().optional(),
  durationMinutes: z.number().int().optional(),
  archived: z.boolean(),
  order: z.number().int(),
  createdAt: isoDateSchema,
})

const habitLogSchema = z.object({
  id: z.string().min(1),
  habitId: z.string().min(1),
  date: isoDateSchema,
  status: z.enum(['empty', 'mvd', 'completed']),
})

const routineSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  startTime: z.string(),
  durationMinutes: z.number().int(),
  frequency: frequencySchema,
  customDays: z.array(weekdaySchema).optional(),
  valueId: z.string().optional(),
  notes: z.string().optional(),
  archived: z.boolean(),
  createdAt: isoDateSchema,
})

const actionItemSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  notes: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high']),
  bucket: z.enum(['today', 'week', 'someday']),
  pinnedToday: z.boolean().optional(),
  dueDate: isoDateSchema.optional(),
  completed: z.boolean(),
  completedAt: isoDateSchema.optional(),
  valueId: z.string().optional(),
  goalId: z.string().optional(),
  milestoneId: z.string().optional(),
  createdAt: isoDateSchema,
})

const dailyPrioritySchema = z.object({
  id: z.string().min(1),
  date: isoDateSchema,
  title: z.string(),
  completed: z.boolean(),
  valueId: z.string().optional(),
  order: z.number().int(),
})

const scheduleBlockSchema = z.object({
  id: z.string().min(1),
  date: isoDateSchema,
  startTime: z.string(),
  durationMinutes: z.number().int(),
  label: z.string(),
  valueId: z.string().optional(),
  linkedActionId: z.string().optional(),
  linkedHabitId: z.string().optional(),
  linkedRoutineId: z.string().optional(),
  notes: z.string().optional(),
})

const dailyReviewSchema = z.object({
  date: isoDateSchema,
  peaceRating: z.number().int().min(1).max(5).nullable(),
  winPrompt: z.string(),
  frictionPrompt: z.string(),
  tomorrowFocus: z.string(),
  updatedAt: z.string(),
})

const weeklyPrioritySchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  completed: z.boolean(),
  pinned: z.boolean().optional(),
  valueId: z.string().optional(),
  goalId: z.string().optional(),
  milestoneId: z.string().optional(),
  actionId: z.string().optional(),
})

const weeklyPlanSchema = z.object({
  weekStart: isoDateSchema,
  intention: z.string(),
  priorities: z.array(weeklyPrioritySchema),
  updatedAt: z.string(),
})

const weeklyReviewSchema = z.object({
  weekStart: isoDateSchema,
  effortlessPrompt: z.string(),
  stressPrompt: z.string(),
  carryForwardPrompt: z.string(),
  updatedAt: z.string(),
})

const monthlyFocusItemSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  completed: z.boolean(),
  valueId: z.string().optional(),
  goalId: z.string().optional(),
})

const monthlyPlanSchema = z.object({
  month: yearMonthSchema,
  theme: z.string(),
  intention: z.string(),
  focusItems: z.array(monthlyFocusItemSchema),
  updatedAt: z.string(),
})

const monthlyReviewSchema = z.object({
  month: yearMonthSchema,
  valueScores: z.record(z.string(), z.number()),
  achievements: z.string(),
  memorableMoments: z.string(),
  challengesLessons: z.string(),
  notesNextMonth: z.string(),
  updatedAt: z.string(),
})

const journalEntrySchema = z.object({
  id: z.string().min(1),
  date: isoDateSchema,
  title: z.string(),
  content: z.string(),
  gratitude: z.string(),
  mood: z.enum(['Calm', 'Grateful', 'Energized', 'Reflective', 'Tired']),
  tags: z.array(z.string()),
  valueId: z.string().optional(),
  updatedAt: z.string(),
})

const calendarEventSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  date: isoDateSchema,
  endDate: isoDateSchema.optional(),
  allDay: z.boolean(),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  category: z.enum(['Personal', 'Family', 'Health', 'Learning', 'Travel']),
  notes: z.string().optional(),
})

const publicHolidaySchema = z.object({
  id: z.string().min(1),
  date: isoDateSchema,
  name: z.string(),
  region: z.string().optional(),
  enabled: z.boolean(),
})

const financeTransactionSchema = z.object({
  id: z.string().min(1),
  date: isoDateSchema,
  type: z.enum(['income', 'expense']),
  category: z.string(),
  amountSen: z.number().int(),
  description: z.string(),
  notes: z.string().optional(),
})

const financeBudgetSchema = z.object({
  category: z.string(),
  limitSen: z.number().int(),
})

const bookSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  author: z.string(),
  status: z.enum(['reading', 'want_to_read', 'finished', 'paused']),
  format: z.enum(['physical', 'ebook', 'audiobook']).optional(),
  coverUrl: z.string().max(250_000).optional(),
  currentPage: z.number().int().min(0).optional(),
  totalPages: z.number().int().min(0).optional(),
  rating: z.number().int().min(1).max(5).optional(),
  startedAt: isoDateSchema.optional(),
  finishedAt: isoDateSchema.optional(),
  notes: z.string().optional(),
  valueId: z.string().optional(),
  createdAt: isoDateSchema,
  updatedAt: z.string(),
})

export const plannerSnapshotSchema = z.object({
  schemaVersion: z.number().int().min(1),
  exportedAt: z.string().optional(),
  settings: appSettingsSchema,
  values: z.array(coreValueSchema),
  goals: z.array(goalSchema),
  habits: z.array(habitSchema),
  habitLogs: z.array(habitLogSchema),
  routines: z.array(routineSchema).default([]),
  actions: z.array(actionItemSchema),
  dailyPriorities: z.array(dailyPrioritySchema),
  scheduleBlocks: z.array(scheduleBlockSchema),
  dailyReviews: z.record(z.string(), dailyReviewSchema),
  weeklyPlans: z.record(z.string(), weeklyPlanSchema),
  weeklyReviews: z.record(z.string(), weeklyReviewSchema),
  monthlyPlans: z.record(z.string(), monthlyPlanSchema),
  monthlyReviews: z.record(z.string(), monthlyReviewSchema),
  journalEntries: z.array(journalEntrySchema),
  calendarEvents: z.array(calendarEventSchema),
  publicHolidays: z.array(publicHolidaySchema),
  transactions: z.array(financeTransactionSchema),
  budgets: z.array(financeBudgetSchema),
  books: z.array(bookSchema).default([]),
})

export type ValidatedPlannerSnapshot = z.infer<typeof plannerSnapshotSchema>
