import type { Context, MiddlewareHandler } from 'hono'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import { and, eq, gt } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import * as schema from '../db/schema'
import type { AppEnv, AuthUser } from '../types'

export const SESSION_COOKIE_NAME = 'mlp_session'
const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000 // 30 days
const PBKDF2_ITERATIONS = 100_000

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  }
  return bytes
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

export function generateRandomHex(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength)
  crypto.getRandomValues(bytes)
  return bytesToHex(bytes)
}

export async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input)
  const digest = await crypto.subtle.digest('SHA-256', encoded)
  return bytesToHex(new Uint8Array(digest))
}

export async function hashPassword(password: string, existingSaltHex?: string): Promise<{ hash: string; salt: string }> {
  const saltBytes = existingSaltHex ? hexToBytes(existingSaltHex) : crypto.getRandomValues(new Uint8Array(16))
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  )
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  )
  return {
    hash: bytesToHex(new Uint8Array(derivedBits)),
    salt: bytesToHex(saltBytes),
  }
}

export async function verifyPassword(password: string, storedHash: string, storedSalt: string): Promise<boolean> {
  const { hash } = await hashPassword(password, storedSalt)
  return timingSafeEqual(hash, storedHash)
}

export function isSecureRequest(c: Context<AppEnv>): boolean {
  const proto = c.req.header('x-forwarded-proto')
  if (proto) return proto === 'https'
  return c.req.url.startsWith('https://')
}

export async function createSession(c: Context<AppEnv>, userId: string): Promise<void> {
  const db = drizzle(c.env.DB, { schema })
  const rawToken = generateRandomHex(32)
  const tokenHash = await sha256Hex(rawToken)
  const now = new Date()
  const expiresAt = new Date(now.getTime() + SESSION_DURATION_MS)

  await db.insert(schema.sessions).values({
    id: `sess_${generateRandomHex(12)}`,
    userId,
    tokenHash,
    expiresAt: expiresAt.toISOString(),
    createdAt: now.toISOString(),
    userAgent: c.req.header('user-agent')?.slice(0, 255) ?? null,
  })

  setCookie(c, SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: isSecureRequest(c),
    path: '/',
    maxAge: Math.floor(SESSION_DURATION_MS / 1000),
  })
}

export async function clearSession(c: Context<AppEnv>): Promise<void> {
  const rawToken = getCookie(c, SESSION_COOKIE_NAME)
  if (rawToken) {
    const tokenHash = await sha256Hex(rawToken)
    const db = drizzle(c.env.DB, { schema })
    await db.delete(schema.sessions).where(eq(schema.sessions.tokenHash, tokenHash))
  }
  deleteCookie(c, SESSION_COOKIE_NAME, {
    path: '/',
    httpOnly: true,
    sameSite: 'Lax',
    secure: isSecureRequest(c),
  })
}

export async function resolveSessionUser(
  c: Context<AppEnv>
): Promise<{ user: AuthUser; tokenHash: string } | null> {
  const rawToken = getCookie(c, SESSION_COOKIE_NAME)
  if (!rawToken) return null

  const tokenHash = await sha256Hex(rawToken)
  const db = drizzle(c.env.DB, { schema })
  const nowIso = new Date().toISOString()

  const rows = await db
    .select({
      userId: schema.users.id,
      username: schema.users.username,
      sessionId: schema.sessions.id,
    })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.sessions.userId, schema.users.id))
    .where(and(eq(schema.sessions.tokenHash, tokenHash), gt(schema.sessions.expiresAt, nowIso)))
    .limit(1)

  const match = rows[0]
  if (!match) return null

  return {
    user: { id: match.userId, username: match.username },
    tokenHash,
  }
}

export const requireAuth: MiddlewareHandler<AppEnv> = async (c, next) => {
  const resolved = await resolveSessionUser(c)
  if (!resolved) {
    return c.json({ error: 'Authentication required' }, 401)
  }
  c.set('user', resolved.user)
  c.set('sessionTokenHash', resolved.tokenHash)
  await next()
}
