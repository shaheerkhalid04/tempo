import { useState } from 'react'
import { format, parseISO, subDays } from 'date-fns'
import { api } from '../api.js'
import Icon from '../components/Icons.jsx'
import { Empty, ErrorBox, Loading } from '../components/States.jsx'
import { useLoad } from '../useLoad.js'
import { STRESS_LEVELS, stressInfo, toKey, todayKey } from '../utils.js'

// The form for one day. "existing" is that day's saved check-in, if there is one.
function CheckInForm({ date, existing, onSaved }) {
  const [level, setLevel] = useState(existing?.level ?? null)
  const [note, setNote] = useState(existing?.note ?? '')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (!level) return setError('Pick a number from 1 to 5')
    setSaving(true)
    setError('')
    try {
      await api(`/checkins/${date}`, { method: 'PUT', body: { level, note } })
      setSaved(true)
      onSaved()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <ErrorBox message={error} />
      <div className="level-options mb-3" role="group" aria-label="Stress level">
        {STRESS_LEVELS.map((item) => (
          <button
            key={item.level}
            type="button"
            className={`level-option ${level === item.level ? 'active' : ''}`}
            aria-pressed={level === item.level}
            onClick={() => {
              setLevel(item.level)
              setSaved(false)
            }}
          >
            <span className="emoji" aria-hidden="true">
              {item.emoji}
            </span>
            <strong>{item.level}</strong>
            <small>{item.label}</small>
          </button>
        ))}
      </div>
      <label className="form-label" htmlFor="note">
        Note (optional)
      </label>
      <textarea
        id="note"
        className="form-control mb-1"
        rows={3}
        maxLength={500}
        placeholder="What made today feel this way?"
        value={note}
        onChange={(e) => {
          setNote(e.target.value)
          setSaved(false)
        }}
      />
      <div className="text-end small text-muted mb-3">{note.length}/500</div>
      <button type="submit" className="btn btn-primary" disabled={saving}>
        {saving ? 'Saving...' : existing ? 'Update check-in' : 'Save check-in'}
      </button>
      {saved && (
        <span className="ms-3 text-success" role="status">
          Saved ♡
        </span>
      )}
    </form>
  )
}

export default function CheckIn() {
  const today = todayKey()
  const [date, setDate] = useState(today)
  const from = toKey(subDays(new Date(), 29))
  const { data, error, loading, reload } = useLoad(`/checkins?from=${from}&to=${today}`)
  const [deleteError, setDeleteError] = useState('')
  // Bumped after a delete so the form starts empty again.
  const [formVersion, setFormVersion] = useState(0)

  const checkins = data?.checkins ?? []
  const existing = checkins.find((c) => c.date === date)

  async function remove(day) {
    if (!window.confirm('Delete this check-in?')) return
    setDeleteError('')
    try {
      await api(`/checkins/${day}`, { method: 'DELETE' })
      setFormVersion((v) => v + 1)
      reload()
    } catch (err) {
      setDeleteError(err.message)
    }
  }

  return (
    <>
      <h1 className="h3 mb-1">Stress Check-in</h1>
      <p className="text-muted">
        A quick moment of self-reflection. Tempo is a planning tool and does not give medical or mental health advice.
      </p>
      <ErrorBox message={error || deleteError} onRetry={reload} />
      {loading && !data && <Loading />}
      {data && (
        <div className="row g-3">
          <div className="col-lg-7">
            <section className="card-soft">
              <div className="card-title-row">
                <h2>
                  {date === today ? 'How heavy does today feel?' : `Check-in for ${format(parseISO(date), 'MMM d')}`}
                </h2>
                {date !== today && (
                  <button type="button" className="btn btn-sm btn-soft" onClick={() => setDate(today)}>
                    Back to today
                  </button>
                )}
              </div>
              <CheckInForm key={`${date}-${formVersion}`} date={date} existing={existing} onSaved={reload} />
            </section>
          </div>
          <div className="col-lg-5">
            <section className="card-soft">
              <div className="card-title-row">
                <h2>Last 30 days</h2>
              </div>
              {checkins.length === 0 && <Empty>No check-ins yet.</Empty>}
              <ul className="task-list">
                {checkins.map((c) => (
                  <li key={c.date} className="task-row">
                    <span className="fs-4" aria-hidden="true">
                      {stressInfo(c.level).emoji}
                    </span>
                    <div className="task-main">
                      <div className="task-title">
                        {format(parseISO(c.date), 'EEE, MMM d')} &middot; {stressInfo(c.level).label}
                      </div>
                      {c.note && <div className="task-meta text-break">{c.note}</div>}
                    </div>
                    <button type="button" className="btn-icon" onClick={() => setDate(c.date)} aria-label={`Edit check-in for ${c.date}`}>
                      <Icon name="edit" size={18} />
                    </button>
                    <button type="button" className="btn-icon" onClick={() => remove(c.date)} aria-label={`Delete check-in for ${c.date}`}>
                      <Icon name="trash" size={18} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}
    </>
  )
}
