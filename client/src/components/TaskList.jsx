import { useState } from 'react'
import { api } from '../api.js'
import { capitalize, daysLeft, dueLabel, todayKey } from '../utils.js'
import Icon from './Icons.jsx'
import { ErrorBox } from './States.jsx'
import TaskForm from './TaskForm.jsx'

function Badge({ task }) {
  if (task.status === 'done') return <span className="pill pill-done">Done</span>
  if (daysLeft(task.due_date) < 0) return <span className="pill pill-overdue">Overdue</span>
  return <span className={`pill pill-${task.priority}`}>{capitalize(task.priority)}</span>
}

// A list of tasks with checkboxes. Set "editable" to show edit and delete buttons.
export default function TaskList({ tasks, onChange, editable = false }) {
  const [editing, setEditing] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')

  async function run(task, request) {
    setBusyId(task.id)
    setError('')
    try {
      await request()
      onChange()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  const toggle = (task) =>
    run(task, () =>
      api(`/tasks/${task.id}/status`, {
        method: 'PATCH',
        body: { status: task.status === 'done' ? 'pending' : 'done', today: todayKey() },
      }),
    )

  function remove(task) {
    if (!window.confirm(`Delete "${task.title}"?`)) return
    run(task, () => api(`/tasks/${task.id}`, { method: 'DELETE' }))
  }

  return (
    <>
      <ErrorBox message={error} />
      <ul className="task-list">
        {tasks.map((task) => (
          <li key={task.id} className={`task-row ${task.status === 'done' ? 'done' : ''}`}>
            <input
              type="checkbox"
              className="form-check-input"
              checked={task.status === 'done'}
              disabled={busyId === task.id}
              onChange={() => toggle(task)}
              aria-label={`Mark "${task.title}" as ${task.status === 'done' ? 'not done' : 'done'}`}
            />
            <div className="task-main">
              <div className="task-title">{task.title}</div>
              <div className="task-meta">
                {task.course_name && (
                  <>
                    <span className="dot" style={{ background: task.course_color }} />
                    {task.course_name} &middot;{' '}
                  </>
                )}
                {capitalize(task.type)} &middot; {dueLabel(task.due_date)}
                {editable && <> &middot; {task.est_hours} h</>}
              </div>
            </div>
            <Badge task={task} />
            {editable && (
              <div className="d-flex">
                <button type="button" className="btn-icon" onClick={() => setEditing(task)} aria-label={`Edit ${task.title}`}>
                  <Icon name="edit" size={18} />
                </button>
                <button type="button" className="btn-icon" onClick={() => remove(task)} aria-label={`Delete ${task.title}`}>
                  <Icon name="trash" size={18} />
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {editing && (
        <TaskForm
          task={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            onChange()
          }}
        />
      )}
    </>
  )
}
