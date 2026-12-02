import express from 'express'
import authRoutes from './_lib/routes/auth.js'
import courseRoutes from './_lib/routes/courses.js'
import taskRoutes from './_lib/routes/tasks.js'
import dashboardRoutes from './_lib/routes/dashboard.js'
import checkinRoutes from './_lib/routes/checkins.js'
import analyticsRoutes from './_lib/routes/analytics.js'
import { HttpError } from './_lib/validation.js'

const app = express()
app.disable('x-powered-by')
app.use(express.json({ limit: '20kb' }))

// Responses contain personal data, so they must never be cached.
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})

app.get('/api/health', (req, res) => res.json({ ok: true }))
app.use('/api/auth', authRoutes)
app.use('/api/courses', courseRoutes)
app.use('/api/tasks', taskRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/checkins', checkinRoutes)
app.use('/api/analytics', analyticsRoutes)

app.use((req, res) => res.status(404).json({ error: 'Not found' }))

// Every error ends up here and is sent as { error: "..." }.
app.use((err, req, res, next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message })
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON' })
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large' })
  console.error(err)
  res.status(500).json({ error: 'Something went wrong on the server' })
})

export default app
