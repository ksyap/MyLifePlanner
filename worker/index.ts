import { Hono } from 'hono'
import type { AppEnv } from './types'
import { authRoutes } from './routes/auth'
import { plannerRoutes } from './routes/planner'

const app = new Hono<AppEnv>()

// Security headers on API responses
app.use('/api/*', async (c, next) => {
  await next()
  c.header('X-Content-Type-Options', 'nosniff')
  c.header('X-Frame-Options', 'DENY')
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin')
  c.header('Cache-Control', 'no-store')
})

app.get('/api/health', (c) => {
  return c.json({ ok: true, service: 'my-2027-life-planner' })
})

app.route('/api/auth', authRoutes)
app.route('/api/planner', plannerRoutes)

app.notFound((c) => {
  if (c.req.path.startsWith('/api/')) {
    return c.json({ error: 'API route not found' }, 404)
  }
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw)
  }
  return c.text('Not Found', 404)
})

app.onError((err, c) => {
  console.error('Worker API error:', err)
  return c.json({ error: 'Internal server error' }, 500)
})

export default app
