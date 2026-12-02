import { useEffect, useState } from 'react'

const LENGTH = { focus: 25 * 60, break: 5 * 60 }

// Kept outside the component so the timer survives moving between pages.
let memory = { mode: 'focus', remaining: LENGTH.focus, endsAt: null }

export default function Pomodoro() {
  const [timer, setTimer] = useState(memory)
  const [now, setNow] = useState(Date.now)
  const running = timer.endsAt !== null

  useEffect(() => {
    memory = timer
  }, [timer])

  useEffect(() => {
    if (!running) return
    setNow(Date.now())
    const interval = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(interval)
  }, [running])

  // Time left is worked out from the end time, so it stays accurate in background tabs.
  const left = running ? Math.max(0, Math.ceil((timer.endsAt - now) / 1000)) : timer.remaining

  // When a session ends, switch between focus and break and wait for the user.
  useEffect(() => {
    if (running && left === 0) {
      const mode = timer.mode === 'focus' ? 'break' : 'focus'
      setTimer({ mode, remaining: LENGTH[mode], endsAt: null })
    }
  }, [running, left, timer.mode])

  const start = () => {
    setNow(Date.now())
    setTimer({ ...timer, endsAt: Date.now() + timer.remaining * 1000 })
  }
  const pause = () => setTimer({ ...timer, remaining: left, endsAt: null })
  const choose = (mode) => setTimer({ mode, remaining: LENGTH[mode], endsAt: null })

  const minutes = String(Math.floor(left / 60)).padStart(2, '0')
  const seconds = String(left % 60).padStart(2, '0')
  const radius = 75
  const circle = 2 * Math.PI * radius
  const done = 1 - left / LENGTH[timer.mode]

  return (
    <section className="card-soft text-center">
      <div className="card-title-row justify-content-center">
        <h2>Pomodoro Timer</h2>
      </div>
      <div className="type-tabs justify-content-center" role="group" aria-label="Timer mode">
        {Object.keys(LENGTH).map((mode) => (
          <button
            key={mode}
            type="button"
            className={`btn btn-sm btn-soft ${timer.mode === mode ? 'active' : ''}`}
            aria-pressed={timer.mode === mode}
            onClick={() => choose(mode)}
          >
            {mode === 'focus' ? 'Focus 25' : 'Break 5'}
          </button>
        ))}
      </div>
      <div className="pomodoro-ring">
        <svg width="170" height="170" viewBox="0 0 170 170" aria-hidden="true">
          <circle cx="85" cy="85" r={radius} fill="none" stroke="#e8e5fb" strokeWidth="12" />
          <circle
            cx="85"
            cy="85"
            r={radius}
            fill="none"
            stroke="#5a4fa8"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circle}
            strokeDashoffset={circle * (1 - done)}
            opacity={done > 0 ? 1 : 0}
          />
        </svg>
        <div className="pomodoro-time" role="timer">
          {minutes}:{seconds}
        </div>
      </div>
      <div className="d-flex justify-content-center gap-2">
        <button type="button" className="btn btn-primary" onClick={running ? pause : start}>
          {running ? 'Pause' : 'Start'}
        </button>
        <button type="button" className="btn btn-soft" onClick={() => choose(timer.mode)}>
          Reset
        </button>
      </div>
      <p className="small text-muted mt-3 mb-0">Focus &bull; Study &bull; Achieve ♡</p>
    </section>
  )
}
