import { useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api.js'
import { useLoad } from '../useLoad.js'
import { todayKey } from '../utils.js'
import Field from './Field.jsx'
import Modal from './Modal.jsx'
import { ErrorBox } from './States.jsx'

function validate(form) {
  const errors = {}
  if (!form.title.trim()) errors.title = 'Give the task a title'
  if (!form.due_date) errors.due_date = 'Pick a due date'
  const hours = Number(form.est_hours)
  if (form.est_hours === '' || hours < 0 || hours > 200) errors.est_hours = 'Enter hours between 0 and 200'
  return errors
}

// Used both for adding a new task and editing an existing one.
export default function TaskForm({ task, onClose, onSaved }) {
  const courses = useLoad('/courses')
  const [form, setForm] = useState({
    title: task?.title ?? '',
    course_id: task?.course_id ?? '',
    type: task?.type ?? 'assignment',
    due_date: task?.due_date ?? todayKey(),
    priority: task?.priority ?? 'medium',
    est_hours: task?.est_hours ?? 2,
  })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [saving, setSaving] = useState(false)

  const bind = (key) => ({
    value: form[key],
    onChange: (e) => setForm({ ...form, [key]: e.target.value }),
    error: errors[key],
  })

  async function submit(event) {
    event.preventDefault()
    const found = validate(form)
    setErrors(found)
    setServerError('')
    if (Object.keys(found).length) return

    setSaving(true)
    try {
      const body = { ...form, est_hours: Number(form.est_hours) }
      await api(task ? `/tasks/${task.id}` : '/tasks', { method: task ? 'PUT' : 'POST', body })
      onSaved()
    } catch (err) {
      setServerError(err.message)
      setSaving(false)
    }
  }

  return (
    <Modal title={task ? 'Edit task' : 'Add task'} onClose={onClose}>
      <ErrorBox message={serverError || courses.error} />
      <form onSubmit={submit} noValidate>
        <Field label="Title" maxLength={120} {...bind('title')} />
        <Field label="Course" as="select" {...bind('course_id')}>
          <option value="">No course</option>
          {courses.data?.courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.name}
            </option>
          ))}
        </Field>
        {courses.data?.courses.length === 0 && (
          <p className="small text-muted mt-n2">
            You have no courses yet. <Link to="/settings">Add one in Settings</Link>.
          </p>
        )}
        <div className="row g-3">
          <div className="col-sm-6">
            <Field label="Type" as="select" {...bind('type')}>
              <option value="assignment">Assignment</option>
              <option value="quiz">Quiz</option>
              <option value="project">Project</option>
            </Field>
          </div>
          <div className="col-sm-6">
            <Field label="Priority" as="select" {...bind('priority')}>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </Field>
          </div>
          <div className="col-sm-6">
            <Field label="Due date" type="date" {...bind('due_date')} />
          </div>
          <div className="col-sm-6">
            <Field label="Estimated hours" type="number" min="0" max="200" step="0.5" {...bind('est_hours')} />
          </div>
        </div>
        <div className="d-flex justify-content-end gap-2">
          <button type="button" className="btn btn-soft" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save task'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
