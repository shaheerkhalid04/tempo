import { Router } from 'express'
import { all, one } from '../db.js'
import { requireAuth } from '../auth.js'
import { TASK_SELECT, URGENCY_ORDER } from '../queries.js'
import * as check from '../validation.js'
import { HttpError } from '../validation.js'

const router = Router()
router.use(requireAuth)

async function findTask(taskId, userId) {
  const task = await one(`${TASK_SELECT} WHERE t.id = ? AND t.user_id = ?`, [taskId, userId])
  if (!task) throw new HttpError(404, 'Task not found')
  return task
}

// A task may only point at a course that belongs to the same user.
async function checkCourse(courseId, userId) {
  if (courseId === null) return
  const course = await one('SELECT id FROM courses WHERE id = ? AND user_id = ?', [courseId, userId])
  if (!course) throw new HttpError(400, 'Course not found')
}

// GET /api/tasks?type=quiz&status=pending&from=2026-12-01&to=2026-12-31&q=math
router.get('/', async (req, res) => {
  const { type, status, from, to, q } = req.query
  // Only fixed SQL text is added here; user values always go in "args".
  const where = ['t.user_id = ?']
  const args = [req.user.id]
  const add = (clause, value) => {
    where.push(clause)
    args.push(value)
  }

  if (type) add('t.type = ?', check.taskType(type))
  if (status) add('t.status = ?', check.status(status))
  if (from) add('t.due_date >= ?', check.date(from, 'from'))
  if (to) add('t.due_date <= ?', check.date(to, 'to'))
  if (typeof q === 'string' && q.trim()) {
    // Escape % and _ so they are searched as normal characters.
    const term = q.trim().slice(0, 120).replace(/[\\%_]/g, '\\$&')
    add("t.title LIKE ? ESCAPE '\\'", `%${term}%`)
  }

  const tasks = await all(`${TASK_SELECT} WHERE ${where.join(' AND ')} ${URGENCY_ORDER}`, args)
  res.json({ tasks })
})

router.get('/:id', async (req, res) => {
  res.json({ task: await findTask(check.id(req.params.id), req.user.id) })
})

router.post('/', async (req, res) => {
  const data = check.task(req.body ?? {})
  await checkCourse(data.course_id, req.user.id)
  const row = await one(
    `INSERT INTO tasks (user_id, course_id, title, type, due_date, priority, est_hours)
     VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    [req.user.id, data.course_id, data.title, data.type, data.due_date, data.priority, data.est_hours],
  )
  res.status(201).json({ task: await findTask(row.id, req.user.id) })
})

router.put('/:id', async (req, res) => {
  const taskId = check.id(req.params.id)
  const data = check.task(req.body ?? {})
  await checkCourse(data.course_id, req.user.id)
  const row = await one(
    `UPDATE tasks SET course_id = ?, title = ?, type = ?, due_date = ?, priority = ?, est_hours = ?
     WHERE id = ? AND user_id = ? RETURNING id`,
    [data.course_id, data.title, data.type, data.due_date, data.priority, data.est_hours, taskId, req.user.id],
  )
  if (!row) throw new HttpError(404, 'Task not found')
  res.json({ task: await findTask(taskId, req.user.id) })
})

// Tick or untick a task. completed_at records the user's local date.
router.patch('/:id/status', async (req, res) => {
  const taskId = check.id(req.params.id)
  const status = check.status(req.body?.status)
  const completedAt = status === 'done' ? check.localToday(req.body?.today) : null
  const row = await one(
    'UPDATE tasks SET status = ?, completed_at = ? WHERE id = ? AND user_id = ? RETURNING id',
    [status, completedAt, taskId, req.user.id],
  )
  if (!row) throw new HttpError(404, 'Task not found')
  res.json({ task: await findTask(taskId, req.user.id) })
})

router.delete('/:id', async (req, res) => {
  const row = await one('DELETE FROM tasks WHERE id = ? AND user_id = ? RETURNING id', [
    check.id(req.params.id),
    req.user.id,
  ])
  if (!row) throw new HttpError(404, 'Task not found')
  res.json({ ok: true })
})

export default router
