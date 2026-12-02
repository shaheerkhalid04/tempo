import { Router } from 'express'
import { all, getDb, one } from '../db.js'
import { requireAuth } from '../auth.js'
import * as check from '../validation.js'
import { HttpError } from '../validation.js'

const router = Router()
router.use(requireAuth)

router.get('/', async (req, res) => {
  const courses = await all(
    `SELECT c.id, c.name, c.color, COUNT(t.id) AS task_count
     FROM courses c LEFT JOIN tasks t ON t.course_id = c.id AND t.user_id = c.user_id
     WHERE c.user_id = ?
     GROUP BY c.id ORDER BY c.name COLLATE NOCASE`,
    [req.user.id],
  )
  res.json({ courses })
})

router.post('/', async (req, res) => {
  const { name, color } = check.course(req.body ?? {})
  const course = await one(
    'INSERT INTO courses (user_id, name, color) VALUES (?, ?, ?) RETURNING id, name, color',
    [req.user.id, name, color],
  )
  res.status(201).json({ course })
})

router.put('/:id', async (req, res) => {
  const { name, color } = check.course(req.body ?? {})
  // "AND user_id = ?" means nobody can edit another student's course.
  const course = await one(
    'UPDATE courses SET name = ?, color = ? WHERE id = ? AND user_id = ? RETURNING id, name, color',
    [name, color, check.id(req.params.id), req.user.id],
  )
  if (!course) throw new HttpError(404, 'Course not found')
  res.json({ course })
})

router.delete('/:id', async (req, res) => {
  const args = [check.id(req.params.id), req.user.id]
  const db = await getDb()
  // Both statements run in one transaction. Tasks are kept, just without a course.
  const [, deleted] = await db.batch(
    [
      { sql: 'UPDATE tasks SET course_id = NULL WHERE course_id = ? AND user_id = ?', args },
      { sql: 'DELETE FROM courses WHERE id = ? AND user_id = ?', args },
    ],
    'write',
  )
  if (!deleted.rowsAffected) throw new HttpError(404, 'Course not found')
  res.json({ ok: true })
})

export default router
