import { Router } from 'express'
import { all, one } from '../db.js'
import { requireAuth } from '../auth.js'
import * as check from '../validation.js'
import { HttpError } from '../validation.js'

const router = Router()
router.use(requireAuth)

// GET /api/checkins?from=2026-11-01&to=2026-12-03  (newest first)
router.get('/', async (req, res) => {
  const from = req.query.from ? check.date(req.query.from, 'from') : '0000-01-01'
  const to = req.query.to ? check.date(req.query.to, 'to') : '9999-12-31'
  const checkins = await all(
    `SELECT date, level, note FROM checkins
     WHERE user_id = ? AND date BETWEEN ? AND ? ORDER BY date DESC LIMIT 366`,
    [req.user.id, from, to],
  )
  res.json({ checkins })
})

router.get('/:date', async (req, res) => {
  const checkin = await one('SELECT date, level, note FROM checkins WHERE user_id = ? AND date = ?', [
    req.user.id,
    check.date(req.params.date),
  ])
  // No check-in yet is a normal situation, so it is not an error.
  res.json({ checkin })
})

// PUT creates the day's check-in, or updates it if it already exists.
router.put('/:date', async (req, res) => {
  const day = check.pastDate(req.params.date)
  const { level, note } = check.checkin(req.body ?? {})
  const checkin = await one(
    `INSERT INTO checkins (user_id, date, level, note) VALUES (?, ?, ?, ?)
     ON CONFLICT (user_id, date) DO UPDATE SET level = excluded.level, note = excluded.note
     RETURNING date, level, note`,
    [req.user.id, day, level, note],
  )
  res.json({ checkin })
})

router.delete('/:date', async (req, res) => {
  const row = await one('DELETE FROM checkins WHERE user_id = ? AND date = ? RETURNING id', [
    req.user.id,
    check.date(req.params.date),
  ])
  if (!row) throw new HttpError(404, 'Check-in not found')
  res.json({ ok: true })
})

export default router
