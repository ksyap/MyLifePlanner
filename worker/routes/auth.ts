import { Hono } from 'hono'
import { and, count, eq, ne } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import * as schema from '../db/schema'
import type { AppEnv } from '../types'
import {
  clearSession,
  createSession,
  generateRandomHex,
  hashPassword,
  requireAuth,
  resolveSessionUser,
  verifyPassword,
} from '../lib/auth'
import { changePasswordSchema, loginSchema, setupSchema } from '../lib/validation'

export const authRoutes = new Hono<AppEnv>()

authRoutes.get('/status', async (c) => {
  const db = drizzle(c.env.DB, { schema })
  const [{ total }] = await db.select({ total: count() }).from(schema.users)
  const hasUser = total > 0

  const resolved = hasUser ? await resolveSessionUser(c) : null
  return c.json({
    hasUser,
    authenticated: Boolean(resolved),
    user: resolved?.user ?? null,
  })
})

authRoutes.post('/setup', async (c) => {
  const db = drizzle(c.env.DB, { schema })
  const [{ total }] = await db.select({ total: count() }).from(schema.users)
  if (total > 0) {
    return c.json({ error: 'Account already configured. Please sign in.' }, 409)
  }

  const body = await c.req.json().catch(() => null)
  const parsed = setupSchema.safeParse(body)
  if (!parsed.success) {
    return c.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid registration details' },
      400
    )
  }

  const username = parsed.data.username.trim()
  const { hash, salt } = await hashPassword(parsed.data.password)
  const now = new Date().toISOString()
  const userId = `usr_${generateRandomHex(8)}`

  await db.insert(schema.users).values({
    id: userId,
    username,
    passwordHash: hash,
    passwordSalt: salt,
    createdAt: now,
    updatedAt: now,
  })

  await createSession(c, userId)
  return c.json({ user: { id: userId, username } }, 201)
})

authRoutes.post('/login', async (c) => {
  const body = await c.req.json().catch(() => null)
  const parsed = loginSchema.safeParse(body)
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid credentials' }, 400)
  }

  const db = drizzle(c.env.DB, { schema })
  const rows = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.username, parsed.data.username.trim()))
    .limit(1)

  const user = rows[0]
  if (!user) {
    return c.json({ error: 'Invalid username or password' }, 401)
  }

  const valid = await verifyPassword(parsed.data.password, user.passwordHash, user.passwordSalt)
  if (!valid) {
    return c.json({ error: 'Invalid username or password' }, 401)
  }

  await createSession(c, user.id)
  return c.json({ user: { id: user.id, username: user.username } })
})

authRoutes.post('/logout', async (c) => {
  await clearSession(c)
  return c.json({ ok: true })
})

authRoutes.post('/change-password', requireAuth, async (c) => {
  const body = await c.req.json().catch(() => null)
  const parsed = changePasswordSchema.safeParse(body)
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid password input' }, 400)
  }

  const currentUser = c.get('user')
  const currentTokenHash = c.get('sessionTokenHash')
  const db = drizzle(c.env.DB, { schema })

  const rows = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, currentUser.id))
    .limit(1)

  const user = rows[0]
  if (!user) {
    return c.json({ error: 'User not found' }, 404)
  }

  const valid = await verifyPassword(parsed.data.currentPassword, user.passwordHash, user.passwordSalt)
  if (!valid) {
    return c.json({ error: 'Current password is incorrect' }, 401)
  }

  const { hash, salt } = await hashPassword(parsed.data.newPassword)
  const now = new Date().toISOString()

  await db
    .update(schema.users)
    .set({ passwordHash: hash, passwordSalt: salt, updatedAt: now })
    .where(eq(schema.users.id, user.id))

  // Revoke other sessions on password change while keeping the current device signed in
  await db
    .delete(schema.sessions)
    .where(
      and(
        eq(schema.sessions.userId, user.id),
        ne(schema.sessions.tokenHash, currentTokenHash)
      )
    )

  return c.json({ ok: true })
})
