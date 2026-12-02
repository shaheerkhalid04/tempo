import jwt from 'jsonwebtoken'
import { one } from './db.js'
import { HttpError } from './validation.js'

const COOKIE = 'tempo_token'
const WEEK_IN_SECONDS = 7 * 24 * 60 * 60

const isProduction = () => Boolean(process.env.VERCEL) || process.env.NODE_ENV === 'production'

function secret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET
  if (isProduction()) throw new Error('JWT_SECRET is not set')
  return 'local-development-only-secret'
}

// httpOnly: JavaScript in the page cannot read the token.
// sameSite lax: other websites cannot send it with their POST requests.
const cookieOptions = () => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: isProduction(),
  path: '/',
})

export function setLoginCookie(res, userId) {
  const token = jwt.sign({ sub: String(userId) }, secret(), { expiresIn: WEEK_IN_SECONDS })
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: WEEK_IN_SECONDS * 1000 })
}

export function clearLoginCookie(res) {
  res.clearCookie(COOKIE, cookieOptions())
}

function readCookie(req) {
  const pairs = (req.headers.cookie || '').split(';')
  for (const pair of pairs) {
    const [key, ...rest] = pair.trim().split('=')
    if (key === COOKIE) return rest.join('=')
  }
  return null
}

// Middleware for protected routes. On success, req.user is the logged-in user.
export async function requireAuth(req, res, next) {
  const token = readCookie(req)
  if (!token) throw new HttpError(401, 'Please log in')

  const key = secret()
  let payload
  try {
    payload = jwt.verify(token, key, { algorithms: ['HS256'] })
  } catch {
    clearLoginCookie(res)
    throw new HttpError(401, 'Your session has expired. Please log in again')
  }

  const user = await one('SELECT id, name, email, created_at FROM users WHERE id = ?', [
    Number(payload.sub),
  ])
  if (!user) {
    clearLoginCookie(res)
    throw new HttpError(401, 'Please log in')
  }
  req.user = user
  next()
}
