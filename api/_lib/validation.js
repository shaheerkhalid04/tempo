// Server-side input checks. Each function returns clean data or throws an HttpError.

export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const fail = (message) => {
  throw new HttpError(400, message)
}

const TYPES = ['assignment', 'quiz', 'project']
const PRIORITIES = ['high', 'medium', 'low']
const STATUSES = ['pending', 'done']

function text(value, label, max, { required = true } = {}) {
  if (value === undefined || value === null) value = ''
  if (typeof value !== 'string') fail(`${label} must be text`)
  const clean = value.trim()
  if (required && !clean) fail(`${label} is required`)
  if (clean.length > max) fail(`${label} must be at most ${max} characters`)
  return clean
}

function oneOf(value, list, label) {
  if (!list.includes(value)) fail(`${label} must be one of: ${list.join(', ')}`)
  return value
}

// A real calendar date written as YYYY-MM-DD (rejects things like 2026-02-30).
export function date(value, label = 'Date') {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    fail(`${label} must be in YYYY-MM-DD format`)
  }
  const parsed = new Date(`${value}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    fail(`${label} is not a real date`)
  }
  return value
}

// The browser tells us its local date because the server runs in UTC.
// Time zones can only differ from UTC by one calendar day.
export function localToday(value) {
  const day = date(value, 'today')
  const diff = Math.abs(Date.parse(day) - Date.parse(new Date().toISOString().slice(0, 10)))
  if (diff > 86_400_000) fail('today does not match the current date')
  return day
}

// Today or earlier. One extra day is allowed for time zones ahead of UTC.
export function pastDate(value) {
  const day = date(value)
  if (Date.parse(day) > Date.now() + 86_400_000) fail('You cannot check in for a future day')
  return day
}

export function id(value) {
  const number = Number(value)
  if (!Number.isInteger(number) || number < 1) throw new HttpError(404, 'Not found')
  return number
}

export function name(value) {
  return text(value, 'Name', 60)
}

export function newPassword(value) {
  if (typeof value !== 'string' || value.length < 8) fail('Password must be at least 8 characters')
  // bcrypt only reads the first 72 bytes, so longer passwords are rejected.
  if (Buffer.byteLength(value) > 72) fail('Password is too long (72 characters maximum)')
  return value
}

export function email(value) {
  const clean = text(value, 'Email', 120).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) fail('Enter a valid email address')
  return clean
}

export function signup(body) {
  return { name: name(body.name), email: email(body.email), password: newPassword(body.password) }
}

export function login(body) {
  if (typeof body.password !== 'string' || !body.password) fail('Password is required')
  return { email: email(body.email), password: body.password }
}

export function course(body) {
  const color = body.color ?? '#6c5ce7'
  if (typeof color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(color)) {
    fail('Color must look like #6c5ce7')
  }
  return { name: text(body.name, 'Course name', 60), color }
}

export function task(body) {
  const hours = Number(body.est_hours ?? 1)
  if (!Number.isFinite(hours) || hours < 0 || hours > 200) {
    fail('Estimated hours must be between 0 and 200')
  }
  const noCourse = body.course_id === undefined || body.course_id === null || body.course_id === ''
  const courseId = noCourse ? null : Number(body.course_id)
  if (!noCourse && (!Number.isInteger(courseId) || courseId < 1)) fail('Choose a valid course')

  return {
    title: text(body.title, 'Title', 120),
    type: oneOf(body.type, TYPES, 'Type'),
    due_date: date(body.due_date, 'Due date'),
    priority: oneOf(body.priority ?? 'medium', PRIORITIES, 'Priority'),
    est_hours: hours,
    course_id: courseId,
  }
}

export function status(value) {
  return oneOf(value, STATUSES, 'Status')
}

export function taskType(value) {
  return oneOf(value, TYPES, 'Type')
}

export function checkin(body) {
  const level = body.level
  if (!Number.isInteger(level) || level < 1 || level > 5) {
    fail('Stress level must be a whole number from 1 to 5')
  }
  return { level, note: text(body.note, 'Note', 500, { required: false }) }
}
