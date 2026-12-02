import { Router } from 'express'
import { all, one } from '../db.js'
import { requireAuth } from '../auth.js'
import { addDays, lastWeek, studyStreak } from '../stats.js'
import * as check from '../validation.js'
import { HttpError } from '../validation.js'

const router = Router()
router.use(requireAuth)

// Totals for one period. "Study hours" are the estimated hours of completed tasks.
async function totals(userId, from, to) {
  const [tasks, stress] = await Promise.all([
    one(
      `SELECT COUNT(*) AS completed, COALESCE(SUM(est_hours), 0) AS hours FROM tasks
       WHERE user_id = ? AND status = 'done' AND completed_at BETWEEN ? AND ?`,
      [userId, from, to],
    ),
    one('SELECT AVG(level) AS average FROM checkins WHERE user_id = ? AND date BETWEEN ? AND ?', [
      userId,
      from,
      to,
    ]),
  ])
  return { completed: tasks.completed, studyHours: tasks.hours, avgStress: stress.average }
}

// GET /api/analytics?today=2026-12-03&days=30
router.get('/', async (req, res) => {
  const today = check.localToday(req.query.today)
  const days = Number(req.query.days ?? 30)
  if (![7, 30, 90].includes(days)) throw new HttpError(400, 'days must be 7, 30 or 90')

  const userId = req.user.id
  const from = addDays(today, 1 - days)
  const weekEnd = addDays(today, 6)

  const [current, previous, stressTrend, subjects, dueSoon, overdue, streak, week] = await Promise.all([
    totals(userId, from, today),
    totals(userId, addDays(from, -days), addDays(from, -1)), // the period just before, for comparison
    all('SELECT date, level FROM checkins WHERE user_id = ? AND date BETWEEN ? AND ? ORDER BY date', [
      userId,
      from,
      today,
    ]),
    all(
      `SELECT COALESCE(c.name, 'No course') AS name, COALESCE(c.color, '#b4b1cc') AS color,
              COUNT(*) AS total, SUM(t.status = 'done') AS done
       FROM tasks t LEFT JOIN courses c ON c.id = t.course_id AND c.user_id = t.user_id
       WHERE t.user_id = ?
       GROUP BY c.id ORDER BY done DESC`,
      [userId],
    ),
    all(
      `SELECT due_date AS day, SUM(est_hours) AS hours, COUNT(*) AS count FROM tasks
       WHERE user_id = ? AND status = 'pending' AND due_date BETWEEN ? AND ?
       GROUP BY due_date`,
      [userId, today, weekEnd],
    ),
    one(
      `SELECT COUNT(*) AS count, COALESCE(SUM(est_hours), 0) AS hours FROM tasks
       WHERE user_id = ? AND status = 'pending' AND due_date < ?`,
      [userId, today],
    ),
    studyStreak(userId, today),
    lastWeek(userId, today),
  ])

  // Weekly workload: estimated hours of pending work due on each of the next 7 days.
  const workload = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(today, i)
    const found = dueSoon.find((r) => r.day === day)
    return { day, hours: found?.hours ?? 0, count: found?.count ?? 0 }
  })

  res.json({ days, current, previous, stressTrend, subjects, workload, overdue, streak, week })
})

export default router
