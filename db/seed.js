// Creates a demo account with realistic data. Dates are relative to today.
// Run with: npm run seed        (add "-- --remote" to seed a Turso database)
import '../scripts/load-env.js'
import bcrypt from 'bcryptjs'
import { addDays, format } from 'date-fns'
import { getDb, one } from '../api/_lib/db.js'

const DEMO = { name: 'Rameen', email: 'demo@tempo.test', password: 'TempoDemo123' }

const url = process.env.TURSO_DATABASE_URL || 'file:./local.db'
if (!url.startsWith('file:') && !process.argv.includes('--remote')) {
  console.error('TURSO_DATABASE_URL points at a remote database.')
  console.error('The demo password is public, so only seed it there on purpose: npm run seed -- --remote')
  process.exit(1)
}

const day = (offset) => format(addDays(new Date(), offset), 'yyyy-MM-dd')

const courses = [
  ['Web Development', '#3b3478'],
  ['Algorithms', '#6c5ce7'],
  ['Mathematics', '#e17093'],
  ['Communication Skills', '#2fa37a'],
]

// [course index, title, type, due (days from today), priority, hours, completed (days from today) or null]
const tasks = [
  [0, 'Web Dev Quiz', 'quiz', 0, 'high', 2, null],
  [2, 'Math Assignment 4', 'assignment', 0, 'medium', 3, 0],
  [3, 'Group Presentation', 'project', 1, 'medium', 4, null],
  [0, 'Final Project Report', 'project', 3, 'high', 8, null],
  [1, 'Graph Traversal Problem Set', 'assignment', 4, 'medium', 3, null],
  [2, 'Linear Algebra Quiz', 'quiz', 5, 'low', 1.5, null],
  [1, 'Algorithms Quiz', 'quiz', 7, 'high', 2, null],
  [0, 'Web Dev Final Project Demo', 'project', 10, 'high', 6, null],
  [3, 'Reflective Essay', 'assignment', 13, 'low', 2.5, null],
  [2, 'Probability Assignment', 'assignment', 18, 'medium', 3, null],
  [1, 'Dynamic Programming Project', 'project', 25, 'medium', 10, null],
  [0, 'React Components Lab', 'assignment', -1, 'medium', 3, -1],
  [1, 'Sorting Analysis', 'assignment', -2, 'high', 4, -2],
  [2, 'Calculus Quiz 3', 'quiz', -3, 'medium', 2, -3],
  [3, 'Peer Review', 'assignment', -4, 'low', 1, -4],
  [0, 'REST API Exercise', 'assignment', -5, 'high', 5, -5],
  [1, 'Recursion Quiz', 'quiz', -6, 'medium', 1.5, -6],
  [2, 'Integration Worksheet', 'assignment', -9, 'low', 2, -9],
  [0, 'Responsive Layout Task', 'assignment', -12, 'medium', 3, -13],
  [1, 'Heap Implementation', 'project', -15, 'high', 6, -15],
  [3, 'Speech Outline', 'assignment', -19, 'low', 1.5, -20],
  [2, 'Matrices Quiz', 'quiz', -22, 'medium', 1.5, -22],
  [0, 'Database Design Draft', 'project', -26, 'medium', 4, -27],
  [1, 'Big-O Worksheet', 'assignment', -33, 'low', 2, -34],
  [2, 'Series Assignment', 'assignment', -40, 'medium', 3, -41],
]

// Stress levels for the previous days, oldest first. Today is left empty so you can try it.
const stress = [2, 2, 3, 2, 3, 3, 4, 3, 2, 2, 1, 2, 3, 3, 4, 4, 5, 4, 3, 3, 2, 3, 3, 4, 3, 2, 2, 2]
const notes = { 5: 'Three deadlines in two days.', 4: 'Busy week, started late.', 1: 'Relaxed and ahead of plan.' }

const db = await getDb()

// Start fresh: remove only the demo account and its data.
const old = await one('SELECT id FROM users WHERE email = ?', [DEMO.email])
if (old) {
  await db.batch(
    ['tasks', 'checkins', 'courses']
      .map((table) => ({ sql: `DELETE FROM ${table} WHERE user_id = ?`, args: [old.id] }))
      .concat({ sql: 'DELETE FROM users WHERE id = ?', args: [old.id] }),
    'write',
  )
}

const user = await one('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?) RETURNING id', [
  DEMO.name,
  DEMO.email,
  await bcrypt.hash(DEMO.password, 10),
])

const courseIds = []
for (const [name, color] of courses) {
  const row = await one('INSERT INTO courses (user_id, name, color) VALUES (?, ?, ?) RETURNING id', [
    user.id,
    name,
    color,
  ])
  courseIds.push(row.id)
}

await db.batch(
  [
    ...tasks.map(([course, title, type, due, priority, hours, done]) => ({
      sql: `INSERT INTO tasks (user_id, course_id, title, type, due_date, priority, est_hours, status, completed_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        user.id,
        courseIds[course],
        title,
        type,
        day(due),
        priority,
        hours,
        done === null ? 'pending' : 'done',
        done === null ? null : day(done),
      ],
    })),
    ...stress.map((level, i) => ({
      sql: 'INSERT INTO checkins (user_id, date, level, note) VALUES (?, ?, ?, ?)',
      args: [user.id, day(i - stress.length), level, notes[level] ?? ''],
    })),
  ],
  'write',
)

console.log(`Seeded ${courses.length} courses, ${tasks.length} tasks and ${stress.length} check-ins.`)
console.log(`Log in as ${DEMO.email} (password is in db/seed.js).`)
