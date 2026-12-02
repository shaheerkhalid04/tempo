import { useState } from 'react'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { useLoad } from '../useLoad.js'
import { toKey, todayKey } from '../utils.js'
import Icon from './Icons.jsx'
import { Empty, ErrorBox } from './States.jsx'
import TaskList from './TaskList.jsx'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

// Month view with a dot under each day that has a pending deadline.
export default function Calendar({ refreshKey, onChange }) {
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const [selected, setSelected] = useState(todayKey)

  // The grid starts on the Monday before the 1st and ends on the Sunday after the last day.
  const first = startOfWeek(month, { weekStartsOn: 1 })
  const last = endOfWeek(endOfMonth(month), { weekStartsOn: 1 })
  const { data, error, reload } = useLoad(`/tasks?from=${toKey(first)}&to=${toKey(last)}`, refreshKey)

  // Group tasks by due date so each day can look up its own list.
  const byDate = {}
  for (const task of data?.tasks ?? []) (byDate[task.due_date] ??= []).push(task)
  const selectedTasks = byDate[selected] ?? []

  function changeMonth(step) {
    const next = addMonths(month, step)
    setMonth(next)
    setSelected(isSameMonth(next, new Date()) ? todayKey() : toKey(next))
  }

  return (
    <section className="card-soft h-100">
      <div className="card-title-row">
        <h2>{format(month, 'MMMM yyyy')}</h2>
        <div>
          <button type="button" className="btn-icon" onClick={() => changeMonth(-1)} aria-label="Previous month">
            <Icon name="left" />
          </button>
          <button type="button" className="btn-icon" onClick={() => changeMonth(1)} aria-label="Next month">
            <Icon name="right" />
          </button>
        </div>
      </div>
      <ErrorBox message={error} onRetry={reload} />
      <div className="calendar-grid">
        {WEEKDAYS.map((day) => (
          <div key={day} className="calendar-weekday">
            {day}
          </div>
        ))}
        {eachDayOfInterval({ start: first, end: last }).map((day) => {
          const key = toKey(day)
          const pending = (byDate[key] ?? []).filter((t) => t.status === 'pending')
          const classes = [
            'calendar-day',
            !isSameMonth(day, month) && 'outside',
            key === todayKey() && 'today',
            key === selected && 'selected',
          ]
          return (
            <button
              key={key}
              type="button"
              className={classes.filter(Boolean).join(' ')}
              onClick={() => setSelected(key)}
              aria-label={`${format(day, 'MMMM d')}${pending.length ? `, ${pending.length} due` : ''}`}
              aria-pressed={key === selected}
            >
              {format(day, 'd')}
              <span className="calendar-dots">
                {pending.slice(0, 3).map((t) => (
                  <span key={t.id} style={{ background: t.course_color ?? '#8b7fd6' }} />
                ))}
              </span>
            </button>
          )
        })}
      </div>
      <h3 className="h6 mt-3 mb-1">Due on {format(parseISO(selected), 'EEE, MMM d')}</h3>
      {selectedTasks.length ? (
        <TaskList
          tasks={selectedTasks}
          onChange={() => {
            reload()
            onChange?.()
          }}
        />
      ) : (
        <Empty>Nothing due on this day.</Empty>
      )}
    </section>
  )
}
