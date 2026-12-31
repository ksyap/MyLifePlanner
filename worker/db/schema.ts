import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  username: text('username').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  passwordSalt: text('password_salt').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
})

export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: text('expires_at').notNull(),
  createdAt: text('created_at').notNull(),
  userAgent: text('user_agent'),
})

export const userSettings = sqliteTable('user_settings', {
  userId: text('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  schemaVersion: integer('schema_version').notNull().default(1),
  settingsJson: text('settings_json').notNull(),
  updatedAt: text('updated_at').notNull(),
})

export const coreValues = sqliteTable('core_values', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  color: text('color').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull(),
})

export const goals = sqliteTable('goals', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  year: integer('year').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  valueId: text('value_id'),
  status: text('status').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: text('created_at').notNull(),
})

export const milestones = sqliteTable('milestones', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  goalId: text('goal_id')
    .notNull()
    .references(() => goals.id, { onDelete: 'cascade' }),
  quarter: text('quarter').notNull(),
  title: text('title').notNull(),
  completed: integer('completed', { mode: 'boolean' }).notNull().default(false),
  completedAt: text('completed_at'),
  notes: text('notes'),
  sortOrder: integer('sort_order').notNull().default(0),
})

export const habits = sqliteTable('habits', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  valueId: text('value_id'),
  goalId: text('goal_id'),
  fullTarget: text('full_target').notNull().default(''),
  mvdLabel: text('mvd_label').notNull().default(''),
  frequency: text('frequency').notNull(),
  customDaysJson: text('custom_days_json'),
  preferredTime: text('preferred_time'),
  durationMinutes: integer('duration_minutes'),
  archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: text('created_at').notNull(),
})

export const habitLogs = sqliteTable('habit_logs', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  habitId: text('habit_id').notNull(),
  date: text('date').notNull(),
  status: text('status').notNull(),
})

export const routines = sqliteTable('routines', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  startTime: text('start_time').notNull(),
  durationMinutes: integer('duration_minutes').notNull().default(30),
  frequency: text('frequency').notNull(),
  customDaysJson: text('custom_days_json'),
  valueId: text('value_id'),
  notes: text('notes'),
  archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull(),
})

export const actions = sqliteTable('actions', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  notes: text('notes'),
  priority: text('priority').notNull().default('medium'),
  bucket: text('bucket').notNull(),
  pinnedToday: integer('pinned_today', { mode: 'boolean' }).notNull().default(false),
  dueDate: text('due_date'),
  completed: integer('completed', { mode: 'boolean' }).notNull().default(false),
  completedAt: text('completed_at'),
  valueId: text('value_id'),
  goalId: text('goal_id'),
  milestoneId: text('milestone_id'),
  createdAt: text('created_at').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
})

export const dailyPriorities = sqliteTable('daily_priorities', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  date: text('date').notNull(),
  title: text('title').notNull(),
  completed: integer('completed', { mode: 'boolean' }).notNull().default(false),
  valueId: text('value_id'),
  sortOrder: integer('sort_order').notNull().default(0),
})

export const scheduleBlocks = sqliteTable('schedule_blocks', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  date: text('date').notNull(),
  startTime: text('start_time').notNull(),
  durationMinutes: integer('duration_minutes').notNull(),
  label: text('label').notNull(),
  valueId: text('value_id'),
  linkedActionId: text('linked_action_id'),
  linkedHabitId: text('linked_habit_id'),
  linkedRoutineId: text('linked_routine_id'),
  notes: text('notes'),
})

export const dailyReviews = sqliteTable(
  'daily_reviews',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: text('date').notNull(),
    peaceRating: integer('peace_rating'),
    winPrompt: text('win_prompt').notNull().default(''),
    frictionPrompt: text('friction_prompt').notNull().default(''),
    tomorrowFocus: text('tomorrow_focus').notNull().default(''),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.date] })]
)

export const weeklyPlans = sqliteTable(
  'weekly_plans',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    weekStart: text('week_start').notNull(),
    intention: text('intention').notNull().default(''),
    prioritiesJson: text('priorities_json').notNull().default('[]'),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.weekStart] })]
)

export const weeklyReviews = sqliteTable(
  'weekly_reviews',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    weekStart: text('week_start').notNull(),
    effortlessPrompt: text('effortless_prompt').notNull().default(''),
    stressPrompt: text('stress_prompt').notNull().default(''),
    carryForwardPrompt: text('carry_forward_prompt').notNull().default(''),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.weekStart] })]
)

export const monthlyPlans = sqliteTable(
  'monthly_plans',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    month: text('month').notNull(),
    theme: text('theme').notNull().default(''),
    intention: text('intention').notNull().default(''),
    focusItemsJson: text('focus_items_json').notNull().default('[]'),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.month] })]
)

export const monthlyReviews = sqliteTable(
  'monthly_reviews',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    month: text('month').notNull(),
    valueScoresJson: text('value_scores_json').notNull().default('{}'),
    achievements: text('achievements').notNull().default(''),
    memorableMoments: text('memorable_moments').notNull().default(''),
    challengesLessons: text('challenges_lessons').notNull().default(''),
    notesNextMonth: text('notes_next_month').notNull().default(''),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.month] })]
)

export const journalEntries = sqliteTable('journal_entries', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  date: text('date').notNull(),
  title: text('title').notNull(),
  content: text('content').notNull().default(''),
  gratitude: text('gratitude').notNull().default(''),
  mood: text('mood').notNull(),
  tagsJson: text('tags_json').notNull().default('[]'),
  valueId: text('value_id'),
  updatedAt: text('updated_at').notNull(),
})

export const calendarEvents = sqliteTable('calendar_events', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  date: text('date').notNull(),
  endDate: text('end_date'),
  allDay: integer('all_day', { mode: 'boolean' }).notNull().default(true),
  startTime: text('start_time'),
  endTime: text('end_time'),
  category: text('category').notNull(),
  notes: text('notes'),
})

export const publicHolidays = sqliteTable('public_holidays', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  date: text('date').notNull(),
  name: text('name').notNull(),
  region: text('region'),
  enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
})

export const financeTransactions = sqliteTable('finance_transactions', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  date: text('date').notNull(),
  type: text('type').notNull(),
  category: text('category').notNull(),
  amountSen: integer('amount_sen').notNull(),
  description: text('description').notNull().default(''),
  notes: text('notes'),
})

export const financeBudgets = sqliteTable(
  'finance_budgets',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    category: text('category').notNull(),
    limitSen: integer('limit_sen').notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.category] })]
)

export const books = sqliteTable('books', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  author: text('author').notNull().default(''),
  status: text('status').notNull(),
  format: text('format'),
  coverUrl: text('cover_url'),
  currentPage: integer('current_page'),
  totalPages: integer('total_pages'),
  rating: integer('rating'),
  startedAt: text('started_at'),
  finishedAt: text('finished_at'),
  notes: text('notes'),
  valueId: text('value_id'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
})
