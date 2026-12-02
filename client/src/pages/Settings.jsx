import { useState } from 'react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { useLoad } from '../useLoad.js'
import Field from '../components/Field.jsx'
import Icon from '../components/Icons.jsx'
import { Empty, ErrorBox, Loading } from '../components/States.jsx'

const COLORS = ['#6c5ce7', '#3b3478', '#e17093', '#2fa37a', '#e0912f', '#3f86d6']

function Courses() {
  const { data, error, loading, reload } = useLoad('/courses')
  const blank = { id: null, name: '', color: COLORS[0] }
  const [form, setForm] = useState(blank)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (!form.name.trim()) return setFormError('Enter a course name')
    setSaving(true)
    setFormError('')
    try {
      const body = { name: form.name, color: form.color }
      await api(form.id ? `/courses/${form.id}` : '/courses', { method: form.id ? 'PUT' : 'POST', body })
      setForm(blank)
      reload()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function remove(course) {
    if (!window.confirm(`Delete "${course.name}"? Its tasks are kept without a course.`)) return
    setFormError('')
    try {
      await api(`/courses/${course.id}`, { method: 'DELETE' })
      if (form.id === course.id) setForm(blank)
      reload()
    } catch (err) {
      setFormError(err.message)
    }
  }

  return (
    <section className="card-soft h-100">
      <div className="card-title-row">
        <h2>Courses</h2>
      </div>
      <form onSubmit={submit} noValidate>
        <Field
          label={form.id ? 'Rename course' : 'New course'}
          placeholder="e.g. Web Development"
          maxLength={60}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          error={formError}
        />
        <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
          {COLORS.map((color) => (
            <button
              key={color}
              type="button"
              className="btn-icon"
              style={{
                background: color,
                width: 28,
                height: 28,
                borderRadius: '50%',
                outline: form.color === color ? '3px solid #8b7fd6' : 'none',
                outlineOffset: 2,
              }}
              aria-label={`Use colour ${color}`}
              aria-pressed={form.color === color}
              onClick={() => setForm({ ...form, color })}
            />
          ))}
          <button type="submit" className="btn btn-primary ms-auto" disabled={saving}>
            {form.id ? 'Save' : 'Add course'}
          </button>
          {form.id && (
            <button type="button" className="btn btn-soft" onClick={() => setForm(blank)}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <ErrorBox message={error} onRetry={reload} />
      {loading && !data && <Loading />}
      {data?.courses.length === 0 && <Empty>No courses yet. Add your first one above.</Empty>}
      <ul className="task-list">
        {data?.courses.map((course) => (
          <li key={course.id} className="task-row">
            <span className="dot" style={{ background: course.color }} />
            <div className="task-main">
              <div className="task-title">{course.name}</div>
              <div className="task-meta">
                {course.task_count} {course.task_count === 1 ? 'task' : 'tasks'}
              </div>
            </div>
            <button type="button" className="btn-icon" onClick={() => setForm(course)} aria-label={`Edit ${course.name}`}>
              <Icon name="edit" size={18} />
            </button>
            <button type="button" className="btn-icon" onClick={() => remove(course)} aria-label={`Delete ${course.name}`}>
              <Icon name="trash" size={18} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

// A small form that reports success or failure under itself.
function SaveForm({ title, button, onSave, children }) {
  const [message, setMessage] = useState({ type: '', text: '' })
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setMessage({ type: '', text: '' })
    try {
      await onSave()
      setMessage({ type: 'success', text: 'Saved' })
    } catch (err) {
      setMessage({ type: 'danger', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="card-soft mb-3" onSubmit={submit} noValidate>
      <div className="card-title-row">
        <h2>{title}</h2>
      </div>
      {children}
      {message.text && <div className={`alert alert-${message.type} py-2`} role="status">{message.text}</div>}
      <button type="submit" className="btn btn-primary" disabled={saving}>
        {button}
      </button>
    </form>
  )
}

export default function Settings() {
  const { user, setUser } = useAuth()
  const [name, setName] = useState(user.name)
  const [passwords, setPasswords] = useState({ current_password: '', new_password: '' })

  async function saveName() {
    const data = await api('/auth/me', { method: 'PUT', body: { name } })
    setUser(data.user)
  }

  async function savePassword() {
    await api('/auth/password', { method: 'PUT', body: passwords })
    setPasswords({ current_password: '', new_password: '' })
  }

  return (
    <>
      <h1 className="h3">Settings</h1>
      <p className="text-muted">Manage your courses and account.</p>
      <div className="row g-3">
        <div className="col-lg-6">
          <Courses />
        </div>
        <div className="col-lg-6">
          <SaveForm title="Profile" button="Save name" onSave={saveName}>
            <Field label="Name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
            <Field label="Email" value={user.email} disabled readOnly />
          </SaveForm>
          <SaveForm title="Password" button="Change password" onSave={savePassword}>
            <Field
              label="Current password"
              type="password"
              autoComplete="current-password"
              value={passwords.current_password}
              onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })}
            />
            <Field
              label="New password (8 characters or more)"
              type="password"
              autoComplete="new-password"
              value={passwords.new_password}
              onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })}
            />
          </SaveForm>
        </div>
      </div>
    </>
  )
}
