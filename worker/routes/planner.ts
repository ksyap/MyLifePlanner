import { Hono } from 'hono'
import { asc, eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import type { BatchItem } from 'drizzle-orm/batch'
import * as schema from '../db/schema'
import type { AppEnv } from '../types'
import { requireAuth } from '../lib/auth'
import { plannerSnapshotSchema, type ValidatedPlannerSnapshot } from '../lib/validation'

export const plannerRoutes = new Hono<AppEnv>()

plannerRoutes.use('*', requireAuth)

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function chunk<T>(items: T[], size: number): T[][] {
  const result: T[][] = []
  for (let i = 0; i < items.length; i += size) {
    result.push(items.slice(i, i + size))
  }
  return result
}

plannerRoutes.get('/snapshot', async (c) => {
  const user = c.get('user')
  const db = drizzle(c.env.DB, { schema })

  const settingsRows = await db
    .select()
    .from(schema.userSettings)
    .where(eq(schema.userSettings.userId, user.id))
    .limit(1)

  if (settingsRows.length === 0) {
    return c.json({ initialized: false, data: null })
  }

  const [
    valueRows,
    goalRows,
    milestoneRows,
    habitRows,
    habitLogRows,
    routineRows,
    actionRows,
    dailyPriorityRows,
    scheduleBlockRows,
    dailyReviewRows,
    weeklyPlanRows,
    weeklyReviewRows,
    monthlyPlanRows,
    monthlyReviewRows,
    journalRows,
    calendarEventRows,
    holidayRows,
    transactionRows,
    budgetRows,
    bookRows,
  ] = await Promise.all([
    db.select().from(schema.coreValues).where(eq(schema.coreValues.userId, user.id)).orderBy(asc(schema.coreValues.sortOrder)),
    db.select().from(schema.goals).where(eq(schema.goals.userId, user.id)).orderBy(asc(schema.goals.sortOrder)),
    db.select().from(schema.milestones).where(eq(schema.milestones.userId, user.id)).orderBy(asc(schema.milestones.sortOrder)),
    db.select().from(schema.habits).where(eq(schema.habits.userId, user.id)).orderBy(asc(schema.habits.sortOrder)),
    db.select().from(schema.habitLogs).where(eq(schema.habitLogs.userId, user.id)),
    db.select().from(schema.routines).where(eq(schema.routines.userId, user.id)),
    db.select().from(schema.actions).where(eq(schema.actions.userId, user.id)).orderBy(asc(schema.actions.sortOrder)),
    db.select().from(schema.dailyPriorities).where(eq(schema.dailyPriorities.userId, user.id)).orderBy(asc(schema.dailyPriorities.sortOrder)),
    db.select().from(schema.scheduleBlocks).where(eq(schema.scheduleBlocks.userId, user.id)),
    db.select().from(schema.dailyReviews).where(eq(schema.dailyReviews.userId, user.id)),
    db.select().from(schema.weeklyPlans).where(eq(schema.weeklyPlans.userId, user.id)),
    db.select().from(schema.weeklyReviews).where(eq(schema.weeklyReviews.userId, user.id)),
    db.select().from(schema.monthlyPlans).where(eq(schema.monthlyPlans.userId, user.id)),
    db.select().from(schema.monthlyReviews).where(eq(schema.monthlyReviews.userId, user.id)),
    db.select().from(schema.journalEntries).where(eq(schema.journalEntries.userId, user.id)),
    db.select().from(schema.calendarEvents).where(eq(schema.calendarEvents.userId, user.id)),
    db.select().from(schema.publicHolidays).where(eq(schema.publicHolidays.userId, user.id)),
    db.select().from(schema.financeTransactions).where(eq(schema.financeTransactions.userId, user.id)),
    db.select().from(schema.financeBudgets).where(eq(schema.financeBudgets.userId, user.id)),
    db.select().from(schema.books).where(eq(schema.books.userId, user.id)),
  ])

  const milestonesByGoal = new Map<string, ValidatedPlannerSnapshot['goals'][number]['milestones']>()
  for (const ms of milestoneRows) {
    const list = milestonesByGoal.get(ms.goalId) ?? []
    list.push({
      id: ms.id,
      goalId: ms.goalId,
      quarter: ms.quarter as 'Q1' | 'Q2' | 'Q3' | 'Q4',
      title: ms.title,
      completed: ms.completed,
      completedAt: ms.completedAt ?? undefined,
      notes: ms.notes ?? undefined,
    })
    milestonesByGoal.set(ms.goalId, list)
  }

  const snapshot = {
    schemaVersion: settingsRows[0].schemaVersion,
    settings: safeJsonParse(settingsRows[0].settingsJson, {}),
    values: valueRows.map((v) => ({
      id: v.id,
      name: v.name,
      description: v.description,
      color: v.color,
      order: v.sortOrder,
      archived: v.archived,
      createdAt: v.createdAt,
    })),
    goals: goalRows.map((g) => ({
      id: g.id,
      year: g.year,
      title: g.title,
      description: g.description,
      valueId: g.valueId ?? undefined,
      status: g.status,
      order: g.sortOrder,
      milestones: milestonesByGoal.get(g.id) ?? [],
      createdAt: g.createdAt,
    })),
    habits: habitRows.map((h) => ({
      id: h.id,
      title: h.title,
      valueId: h.valueId ?? undefined,
      goalId: h.goalId ?? undefined,
      fullTarget: h.fullTarget,
      mvdLabel: h.mvdLabel,
      frequency: h.frequency,
      customDays: h.customDaysJson ? safeJsonParse(h.customDaysJson, undefined) : undefined,
      preferredTime: h.preferredTime ?? undefined,
      durationMinutes: h.durationMinutes ?? undefined,
      archived: h.archived,
      order: h.sortOrder,
      createdAt: h.createdAt,
    })),
    habitLogs: habitLogRows.map((l) => ({
      id: l.id,
      habitId: l.habitId,
      date: l.date,
      status: l.status,
    })),
    routines: routineRows.map((r) => ({
      id: r.id,
      title: r.title,
      startTime: r.startTime,
      durationMinutes: r.durationMinutes,
      frequency: r.frequency,
      customDays: r.customDaysJson ? safeJsonParse(r.customDaysJson, undefined) : undefined,
      valueId: r.valueId ?? undefined,
      notes: r.notes ?? undefined,
      archived: r.archived,
      createdAt: r.createdAt,
    })),
    actions: actionRows.map((a) => ({
      id: a.id,
      title: a.title,
      notes: a.notes ?? undefined,
      priority: a.priority,
      bucket: a.bucket,
      pinnedToday: a.pinnedToday,
      dueDate: a.dueDate ?? undefined,
      completed: a.completed,
      completedAt: a.completedAt ?? undefined,
      valueId: a.valueId ?? undefined,
      goalId: a.goalId ?? undefined,
      milestoneId: a.milestoneId ?? undefined,
      createdAt: a.createdAt,
    })),
    dailyPriorities: dailyPriorityRows.map((p) => ({
      id: p.id,
      date: p.date,
      title: p.title,
      completed: p.completed,
      valueId: p.valueId ?? undefined,
      order: p.sortOrder,
    })),
    scheduleBlocks: scheduleBlockRows.map((b) => ({
      id: b.id,
      date: b.date,
      startTime: b.startTime,
      durationMinutes: b.durationMinutes,
      label: b.label,
      valueId: b.valueId ?? undefined,
      linkedActionId: b.linkedActionId ?? undefined,
      linkedHabitId: b.linkedHabitId ?? undefined,
      linkedRoutineId: b.linkedRoutineId ?? undefined,
      notes: b.notes ?? undefined,
    })),
    dailyReviews: Object.fromEntries(
      dailyReviewRows.map((r) => [
        r.date,
        {
          date: r.date,
          peaceRating: r.peaceRating,
          winPrompt: r.winPrompt,
          frictionPrompt: r.frictionPrompt,
          tomorrowFocus: r.tomorrowFocus,
          updatedAt: r.updatedAt,
        },
      ])
    ),
    weeklyPlans: Object.fromEntries(
      weeklyPlanRows.map((p) => [
        p.weekStart,
        {
          weekStart: p.weekStart,
          intention: p.intention,
          priorities: safeJsonParse(p.prioritiesJson, []),
          updatedAt: p.updatedAt,
        },
      ])
    ),
    weeklyReviews: Object.fromEntries(
      weeklyReviewRows.map((r) => [
        r.weekStart,
        {
          weekStart: r.weekStart,
          effortlessPrompt: r.effortlessPrompt,
          stressPrompt: r.stressPrompt,
          carryForwardPrompt: r.carryForwardPrompt,
          updatedAt: r.updatedAt,
        },
      ])
    ),
    monthlyPlans: Object.fromEntries(
      monthlyPlanRows.map((p) => [
        p.month,
        {
          month: p.month,
          theme: p.theme,
          intention: p.intention,
          focusItems: safeJsonParse(p.focusItemsJson, []),
          updatedAt: p.updatedAt,
        },
      ])
    ),
    monthlyReviews: Object.fromEntries(
      monthlyReviewRows.map((r) => [
        r.month,
        {
          month: r.month,
          valueScores: safeJsonParse(r.valueScoresJson, {}),
          achievements: r.achievements,
          memorableMoments: r.memorableMoments,
          challengesLessons: r.challengesLessons,
          notesNextMonth: r.notesNextMonth,
          updatedAt: r.updatedAt,
        },
      ])
    ),
    journalEntries: journalRows.map((j) => ({
      id: j.id,
      date: j.date,
      title: j.title,
      content: j.content,
      gratitude: j.gratitude,
      mood: j.mood,
      tags: safeJsonParse(j.tagsJson, []),
      valueId: j.valueId ?? undefined,
      updatedAt: j.updatedAt,
    })),
    calendarEvents: calendarEventRows.map((e) => ({
      id: e.id,
      title: e.title,
      date: e.date,
      endDate: e.endDate ?? undefined,
      allDay: e.allDay,
      startTime: e.startTime ?? undefined,
      endTime: e.endTime ?? undefined,
      category: e.category,
      notes: e.notes ?? undefined,
    })),
    publicHolidays: holidayRows.map((h) => ({
      id: h.id,
      date: h.date,
      name: h.name,
      region: h.region ?? undefined,
      enabled: h.enabled,
    })),
    transactions: transactionRows.map((t) => ({
      id: t.id,
      date: t.date,
      type: t.type,
      category: t.category,
      amountSen: t.amountSen,
      description: t.description,
      notes: t.notes ?? undefined,
    })),
    budgets: budgetRows.map((b) => ({
      category: b.category,
      limitSen: b.limitSen,
    })),
    books: bookRows.map((bk) => ({
      id: bk.id,
      title: bk.title,
      author: bk.author,
      status: bk.status,
      format: bk.format ?? undefined,
      coverUrl: bk.coverUrl ?? undefined,
      currentPage: bk.currentPage ?? undefined,
      totalPages: bk.totalPages ?? undefined,
      rating: bk.rating ?? undefined,
      startedAt: bk.startedAt ?? undefined,
      finishedAt: bk.finishedAt ?? undefined,
      notes: bk.notes ?? undefined,
      valueId: bk.valueId ?? undefined,
      createdAt: bk.createdAt,
      updatedAt: bk.updatedAt,
    })),
  }

  return c.json({
    initialized: true,
    updatedAt: settingsRows[0].updatedAt,
    data: snapshot,
  })
})

plannerRoutes.put('/snapshot', async (c) => {
  const user = c.get('user')
  const rawBody = await c.req.json().catch(() => null)
  const parsed = plannerSnapshotSchema.safeParse(rawBody)

  if (!parsed.success) {
    return c.json(
      {
        error: 'Invalid planner data payload',
        details: parsed.error.issues.slice(0, 5),
      },
      400
    )
  }

  const data = parsed.data
  const db = drizzle(c.env.DB, { schema })
  const now = new Date().toISOString()

  const statements: BatchItem<'sqlite'>[] = [
    // Upsert settings
    db
      .insert(schema.userSettings)
      .values({
        userId: user.id,
        schemaVersion: data.schemaVersion,
        settingsJson: JSON.stringify(data.settings),
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: schema.userSettings.userId,
        set: {
          schemaVersion: data.schemaVersion,
          settingsJson: JSON.stringify(data.settings),
          updatedAt: now,
        },
      }),

    // Clear existing user rows across normalized tables before inserting fresh state atomically
    db.delete(schema.milestones).where(eq(schema.milestones.userId, user.id)),
    db.delete(schema.goals).where(eq(schema.goals.userId, user.id)),
    db.delete(schema.coreValues).where(eq(schema.coreValues.userId, user.id)),
    db.delete(schema.habitLogs).where(eq(schema.habitLogs.userId, user.id)),
    db.delete(schema.habits).where(eq(schema.habits.userId, user.id)),
    db.delete(schema.routines).where(eq(schema.routines.userId, user.id)),
    db.delete(schema.actions).where(eq(schema.actions.userId, user.id)),
    db.delete(schema.dailyPriorities).where(eq(schema.dailyPriorities.userId, user.id)),
    db.delete(schema.scheduleBlocks).where(eq(schema.scheduleBlocks.userId, user.id)),
    db.delete(schema.dailyReviews).where(eq(schema.dailyReviews.userId, user.id)),
    db.delete(schema.weeklyPlans).where(eq(schema.weeklyPlans.userId, user.id)),
    db.delete(schema.weeklyReviews).where(eq(schema.weeklyReviews.userId, user.id)),
    db.delete(schema.monthlyPlans).where(eq(schema.monthlyPlans.userId, user.id)),
    db.delete(schema.monthlyReviews).where(eq(schema.monthlyReviews.userId, user.id)),
    db.delete(schema.journalEntries).where(eq(schema.journalEntries.userId, user.id)),
    db.delete(schema.calendarEvents).where(eq(schema.calendarEvents.userId, user.id)),
    db.delete(schema.publicHolidays).where(eq(schema.publicHolidays.userId, user.id)),
    db.delete(schema.financeTransactions).where(eq(schema.financeTransactions.userId, user.id)),
    db.delete(schema.financeBudgets).where(eq(schema.financeBudgets.userId, user.id)),
    db.delete(schema.books).where(eq(schema.books.userId, user.id)),
  ]

  // Chunk inserts safely under D1's 100-bound-parameter-per-query limit
  for (const batch of chunk(data.values, 10)) {
    statements.push(
      db.insert(schema.coreValues).values(
        batch.map((v) => ({
          id: v.id,
          userId: user.id,
          name: v.name,
          description: v.description,
          color: v.color,
          sortOrder: v.order,
          archived: v.archived,
          createdAt: v.createdAt,
        }))
      )
    )
  }

  for (const batch of chunk(data.goals, 8)) {
    statements.push(
      db.insert(schema.goals).values(
        batch.map((g, idx) => ({
          id: g.id,
          userId: user.id,
          year: g.year,
          title: g.title,
          description: g.description,
          valueId: g.valueId ?? null,
          status: g.status,
          sortOrder: g.order ?? idx,
          createdAt: g.createdAt,
        }))
      )
    )
  }

  const flatMilestones = data.goals.flatMap((g) =>
    g.milestones.map((m, idx) => ({
      id: m.id,
      userId: user.id,
      goalId: g.id,
      quarter: m.quarter,
      title: m.title,
      completed: m.completed,
      completedAt: m.completedAt ?? null,
      notes: m.notes ?? null,
      sortOrder: idx,
    }))
  )
  for (const batch of chunk(flatMilestones, 10)) {
    statements.push(db.insert(schema.milestones).values(batch))
  }

  for (const batch of chunk(data.habits, 6)) {
    statements.push(
      db.insert(schema.habits).values(
        batch.map((h) => ({
          id: h.id,
          userId: user.id,
          title: h.title,
          valueId: h.valueId ?? null,
          goalId: h.goalId ?? null,
          fullTarget: h.fullTarget,
          mvdLabel: h.mvdLabel,
          frequency: h.frequency,
          customDaysJson: h.customDays ? JSON.stringify(h.customDays) : null,
          preferredTime: h.preferredTime ?? null,
          durationMinutes: h.durationMinutes ?? null,
          archived: h.archived,
          sortOrder: h.order,
          createdAt: h.createdAt,
        }))
      )
    )
  }

  for (const batch of chunk(data.habitLogs, 15)) {
    statements.push(
      db.insert(schema.habitLogs).values(
        batch.map((l) => ({
          id: l.id,
          userId: user.id,
          habitId: l.habitId,
          date: l.date,
          status: l.status,
        }))
      )
    )
  }

  for (const batch of chunk(data.routines, 8)) {
    statements.push(
      db.insert(schema.routines).values(
        batch.map((r) => ({
          id: r.id,
          userId: user.id,
          title: r.title,
          startTime: r.startTime,
          durationMinutes: r.durationMinutes,
          frequency: r.frequency,
          customDaysJson: r.customDays ? JSON.stringify(r.customDays) : null,
          valueId: r.valueId ?? null,
          notes: r.notes ?? null,
          archived: r.archived,
          createdAt: r.createdAt,
        }))
      )
    )
  }

  for (const batch of chunk(data.actions, 6)) {
    statements.push(
      db.insert(schema.actions).values(
        batch.map((a, idx) => ({
          id: a.id,
          userId: user.id,
          title: a.title,
          notes: a.notes ?? null,
          priority: a.priority,
          bucket: a.bucket,
          pinnedToday: Boolean(a.pinnedToday),
          dueDate: a.dueDate ?? null,
          completed: a.completed,
          completedAt: a.completedAt ?? null,
          valueId: a.valueId ?? null,
          goalId: a.goalId ?? null,
          milestoneId: a.milestoneId ?? null,
          createdAt: a.createdAt,
          sortOrder: idx,
        }))
      )
    )
  }

  for (const batch of chunk(data.dailyPriorities, 12)) {
    statements.push(
      db.insert(schema.dailyPriorities).values(
        batch.map((p) => ({
          id: p.id,
          userId: user.id,
          date: p.date,
          title: p.title,
          completed: p.completed,
          valueId: p.valueId ?? null,
          sortOrder: p.order,
        }))
      )
    )
  }

  for (const batch of chunk(data.scheduleBlocks, 8)) {
    statements.push(
      db.insert(schema.scheduleBlocks).values(
        batch.map((b) => ({
          id: b.id,
          userId: user.id,
          date: b.date,
          startTime: b.startTime,
          durationMinutes: b.durationMinutes,
          label: b.label,
          valueId: b.valueId ?? null,
          linkedActionId: b.linkedActionId ?? null,
          linkedHabitId: b.linkedHabitId ?? null,
          linkedRoutineId: b.linkedRoutineId ?? null,
          notes: b.notes ?? null,
        }))
      )
    )
  }

  for (const batch of chunk(Object.values(data.dailyReviews), 10)) {
    statements.push(
      db.insert(schema.dailyReviews).values(
        batch.map((r) => ({
          userId: user.id,
          date: r.date,
          peaceRating: r.peaceRating,
          winPrompt: r.winPrompt,
          frictionPrompt: r.frictionPrompt,
          tomorrowFocus: r.tomorrowFocus,
          updatedAt: r.updatedAt,
        }))
      )
    )
  }

  for (const batch of chunk(Object.values(data.weeklyPlans), 15)) {
    statements.push(
      db.insert(schema.weeklyPlans).values(
        batch.map((p) => ({
          userId: user.id,
          weekStart: p.weekStart,
          intention: p.intention,
          prioritiesJson: JSON.stringify(p.priorities),
          updatedAt: p.updatedAt,
        }))
      )
    )
  }

  for (const batch of chunk(Object.values(data.weeklyReviews), 12)) {
    statements.push(
      db.insert(schema.weeklyReviews).values(
        batch.map((r) => ({
          userId: user.id,
          weekStart: r.weekStart,
          effortlessPrompt: r.effortlessPrompt,
          stressPrompt: r.stressPrompt,
          carryForwardPrompt: r.carryForwardPrompt,
          updatedAt: r.updatedAt,
        }))
      )
    )
  }

  for (const batch of chunk(Object.values(data.monthlyPlans), 12)) {
    statements.push(
      db.insert(schema.monthlyPlans).values(
        batch.map((p) => ({
          userId: user.id,
          month: p.month,
          theme: p.theme,
          intention: p.intention,
          focusItemsJson: JSON.stringify(p.focusItems),
          updatedAt: p.updatedAt,
        }))
      )
    )
  }

  for (const batch of chunk(Object.values(data.monthlyReviews), 10)) {
    statements.push(
      db.insert(schema.monthlyReviews).values(
        batch.map((r) => ({
          userId: user.id,
          month: r.month,
          valueScoresJson: JSON.stringify(r.valueScores),
          achievements: r.achievements,
          memorableMoments: r.memorableMoments,
          challengesLessons: r.challengesLessons,
          notesNextMonth: r.notesNextMonth,
          updatedAt: r.updatedAt,
        }))
      )
    )
  }

  for (const batch of chunk(data.journalEntries, 10)) {
    statements.push(
      db.insert(schema.journalEntries).values(
        batch.map((j) => ({
          id: j.id,
          userId: user.id,
          date: j.date,
          title: j.title,
          content: j.content,
          gratitude: j.gratitude,
          mood: j.mood,
          tagsJson: JSON.stringify(j.tags),
          valueId: j.valueId ?? null,
          updatedAt: j.updatedAt,
        }))
      )
    )
  }

  for (const batch of chunk(data.calendarEvents, 10)) {
    statements.push(
      db.insert(schema.calendarEvents).values(
        batch.map((e) => ({
          id: e.id,
          userId: user.id,
          title: e.title,
          date: e.date,
          endDate: e.endDate ?? null,
          allDay: e.allDay,
          startTime: e.startTime ?? null,
          endTime: e.endTime ?? null,
          category: e.category,
          notes: e.notes ?? null,
        }))
      )
    )
  }

  for (const batch of chunk(data.publicHolidays, 12)) {
    statements.push(
      db.insert(schema.publicHolidays).values(
        batch.map((h) => ({
          id: h.id,
          userId: user.id,
          date: h.date,
          name: h.name,
          region: h.region ?? null,
          enabled: h.enabled,
        }))
      )
    )
  }

  for (const batch of chunk(data.transactions, 10)) {
    statements.push(
      db.insert(schema.financeTransactions).values(
        batch.map((t) => ({
          id: t.id,
          userId: user.id,
          date: t.date,
          type: t.type,
          category: t.category,
          amountSen: t.amountSen,
          description: t.description,
          notes: t.notes ?? null,
        }))
      )
    )
  }

  for (const batch of chunk(data.budgets, 25)) {
    statements.push(
      db.insert(schema.financeBudgets).values(
        batch.map((b) => ({
          userId: user.id,
          category: b.category,
          limitSen: b.limitSen,
        }))
      )
    )
  }

  for (const batch of chunk(data.books, 5)) {
    statements.push(
      db.insert(schema.books).values(
        batch.map((bk) => ({
          id: bk.id,
          userId: user.id,
          title: bk.title,
          author: bk.author,
          status: bk.status,
          format: bk.format ?? null,
          coverUrl: bk.coverUrl ?? null,
          currentPage: bk.currentPage ?? null,
          totalPages: bk.totalPages ?? null,
          rating: bk.rating ?? null,
          startedAt: bk.startedAt ?? null,
          finishedAt: bk.finishedAt ?? null,
          notes: bk.notes ?? null,
          valueId: bk.valueId ?? null,
          createdAt: bk.createdAt,
          updatedAt: bk.updatedAt,
        }))
      )
    )
  }

  await db.batch(statements as [BatchItem<'sqlite'>, ...BatchItem<'sqlite'>[]])

  return c.json({ ok: true, updatedAt: now })
})
