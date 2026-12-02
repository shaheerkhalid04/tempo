import { Router } from 'express'
import { all, one } from '../db.js'
import { requireAuth } from '../auth.js'
import { TASK_SELECT, URGENCY_ORDER } from '../queries.js'
import { lastWeek, studyStreak } from '../stats.js'
import * as check from '../validation.js'

const router = Router()
router.use(requireAuth)

// GET /api/dashboard?today=2026-12-03  (everything the home screen needs in one call)
router.get('/', async (req, res) => {
  const today = check.localToday(req.query.today)
  const userId = req.user.id

  const [top3, doneToday, upcoming, checkin, streak, week] = await Promise.all([
    // Today's Top 3: pending tasks, soonest due date first, then priority.
    // Overdue tasks have the earliest dates, so they naturally come first.
    all(`${TASK_SELECT} WHERE t.user_id = ? AND t.status = 'pending' ${URGENCY_ORDER} LIMIT 3`, [userId]),
    all(`${TASK_SELECT} WHERE t.user_id = ? AND t.status = 'done' AND t.completed_at = ? ${URGENCY_ORDER}`, [
      userId,
      today,
    ]),
    all(
      `${TASK_SELECT} WHERE t.user_id = ? AND t.status = 'pending' AND t.due_date >= ? ${URGENCY_ORDER} LIMIT 5`,
      [userId, today],
    ),
    one('SELECT date, level, note FROM checkins WHERE user_id = ? AND date = ?', [userId, today]),
    studyStreak(userId, today),
    lastWeek(userId, today),
  ])

  res.json({ top3, doneToday, upcoming, checkin, streak, week })
})

export default router
