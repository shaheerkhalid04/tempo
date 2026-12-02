import { all } from './db.js'

// Moves a YYYY-MM-DD string forwards or backwards by whole days (done in UTC).
export const addDays = (day, n) => new Date(Date.parse(day) + n * 86_400_000).toISOString().slice(0, 10)

// Study streak: how many days in a row, ending today, had at least one completed task.
// If nothing is finished yet today, the streak from yesterday is still alive.
export async function studyStreak(userId, today) {
  const rows = await all(
    `SELECT DISTINCT completed_at AS day FROM tasks
     WHERE user_id = ? AND status = 'done' AND completed_at <= ?
     ORDER BY completed_at DESC`,
    [userId, today],
  )
  const days = new Set(rows.map((r) => r.day))

  let cursor = days.has(today) ? today : addDays(today, -1)
  let streak = 0
  while (days.has(cursor)) {
    streak += 1
    cursor = addDays(cursor, -1)
  }
  return streak
}

// Number of tasks completed on each of the last 7 days, oldest first.
export async function lastWeek(userId, today) {
  const rows = await all(
    `SELECT completed_at AS day, COUNT(*) AS count FROM tasks
     WHERE user_id = ? AND status = 'done' AND completed_at BETWEEN ? AND ?
     GROUP BY completed_at`,
    [userId, addDays(today, -6), today],
  )
  return Array.from({ length: 7 }, (_, i) => {
    const day = addDays(today, i - 6)
    return { day, count: rows.find((r) => r.day === day)?.count ?? 0 }
  })
}
