import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { endOfMonth, endOfWeek, startOfMonth, startOfWeek } from 'date-fns'
import Icon from '../components/Icons.jsx'
import Pomodoro from '../components/Pomodoro.jsx'
import { Empty, ErrorBox, Loading } from '../components/States.jsx'
import TaskForm from '../components/TaskForm.jsx'
import TaskList from '../components/TaskList.jsx'
import UpcomingDeadlines from '../components/UpcomingDeadlines.jsx'
import { useLoad } from '../useLoad.js'
import { toKey, todayKey } from '../utils.js'

const TABS = [
  { value: '', label: 'All' },
  { value: 'assignment', label: 'Assignments' },
  { value: 'quiz', label: 'Quizzes' },
  { value: 'project', label: 'Projects' },
]

// Turns the chosen period into from/to dates for the API. Weeks start on Monday.
function dateRange(period) {
  const now = new Date()
  if (period === 'week') {
    return { from: toKey(startOfWeek(now, { weekStartsOn: 1 })), to: toKey(endOfWeek(now, { weekStartsOn: 1 })) }
  }
  if (period === 'month') return { from: toKey(startOfMonth(now)), to: toKey(endOfMonth(now)) }
  return {}
}

export default function Planner() {
  const [type, setType] = useState('')
  const [period, setPeriod] = useState('all')
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const [adding, setAdding] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const refresh = () => setRefreshKey((k) => k + 1)

  const query = new URLSearchParams(dateRange(period))
  if (type) query.set('type', type)
  if (q) query.set('q', q)

  const list = useLoad(`/tasks?${query}`, refreshKey)
  const upcoming = useLoad(`/tasks?status=pending&from=${todayKey()}`, refreshKey)

  // Pending tasks first, finished ones at the bottom (the API already sorts by date).
  const tasks = [...(list.data?.tasks ?? [])].sort((a, b) => (a.status === 'done') - (b.status === 'done'))

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
        <div>
          <h1 className="h3 mb-1">Study Planner</h1>
          <p className="text-muted mb-0">Organise your tasks and stay on track.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
          <Icon name="plus" size={18} /> Add Task
        </button>
      </div>

      <div className="d-flex flex-wrap justify-content-between gap-2 mb-3">
        <div className="type-tabs" role="group" aria-label="Task type">
          {TABS.map((tab) => (
            <button
              key={tab.label}
              type="button"
              className={`btn btn-sm btn-soft ${type === tab.value ? 'active' : ''}`}
              aria-pressed={type === tab.value}
              onClick={() => setType(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <select
          className="form-select form-select-sm w-auto"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          aria-label="Time period"
        >
          <option value="all">All time</option>
          <option value="week">This week</option>
          <option value="month">This month</option>
        </select>
      </div>

      {q && (
        <p>
          Results for <strong>&quot;{q}&quot;</strong>{' '}
          <button type="button" className="btn btn-sm btn-soft ms-2" onClick={() => setSearchParams({})}>
            Clear search
          </button>
        </p>
      )}

      <div className="row g-3">
        <div className="col-xl-8">
          <section className="card-soft h-100">
            <ErrorBox message={list.error} onRetry={list.reload} />
            {list.loading && !list.data ? (
              <Loading />
            ) : (
              <>
                {!list.error && tasks.length === 0 && <Empty>No tasks match this view.</Empty>}
                <TaskList tasks={tasks} onChange={refresh} editable />
              </>
            )}
          </section>
        </div>
        <div className="col-xl-4">
          <Pomodoro />
        </div>
        <div className="col-12">
          <ErrorBox message={upcoming.error} onRetry={upcoming.reload} />
          {upcoming.data && <UpcomingDeadlines tasks={upcoming.data.tasks.slice(0, 5)} />}
        </div>
      </div>

      {adding && (
        <TaskForm
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false)
            refresh()
          }}
        />
      )}
    </>
  )
}
