import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { one } from '../db.js'
import { clearLoginCookie, requireAuth, setLoginCookie } from '../auth.js'
import * as check from '../validation.js'
import { HttpError } from '../validation.js'

const router = Router()

router.post('/signup', async (req, res) => {
  const { name, email, password } = check.signup(req.body ?? {})
  const hash = await bcrypt.hash(password, 10)

  // ON CONFLICT returns no row when the email is already registered.
  const user = await one(
    `INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)
     ON CONFLICT (email) DO NOTHING
     RETURNING id, name, email, created_at`,
    [name, email, hash],
  )
  if (!user) throw new HttpError(409, 'An account with this email already exists')

  setLoginCookie(res, user.id)
  res.status(201).json({ user })
})

router.post('/login', async (req, res) => {
  const { email, password } = check.login(req.body ?? {})
  const row = await one('SELECT * FROM users WHERE email = ?', [email])
  const ok = row && (await bcrypt.compare(password, row.password_hash))
  // Same message for both cases so nobody can discover which emails exist here.
  if (!ok) throw new HttpError(401, 'Wrong email or password')

  setLoginCookie(res, row.id)
  const { id, name, created_at } = row
  res.json({ user: { id, name, email: row.email, created_at } })
})

router.post('/logout', (req, res) => {
  clearLoginCookie(res)
  res.json({ ok: true })
})

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user })
})

router.put('/me', requireAuth, async (req, res) => {
  const name = check.name(req.body?.name)
  const user = await one(
    'UPDATE users SET name = ? WHERE id = ? RETURNING id, name, email, created_at',
    [name, req.user.id],
  )
  res.json({ user })
})

router.put('/password', requireAuth, async (req, res) => {
  const { current_password: current, new_password: next } = req.body ?? {}
  const password = check.newPassword(next)
  const row = await one('SELECT password_hash FROM users WHERE id = ?', [req.user.id])
  if (typeof current !== 'string' || !(await bcrypt.compare(current, row.password_hash))) {
    throw new HttpError(400, 'Current password is wrong')
  }
  await one('UPDATE users SET password_hash = ? WHERE id = ?', [
    await bcrypt.hash(password, 10),
    req.user.id,
  ])
  res.json({ ok: true })
})

export default router
