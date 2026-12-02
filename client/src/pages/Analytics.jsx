import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import Icon from '../components/Icons.jsx'
import { Empty, ErrorBox, Loading } from '../components/States.jsx'
import StreakCard from '../components/StreakCard.jsx'
import { useLoad } from '../useLoad.js'
import { stressInfo, todayKey } from '../utils.js'

const TIPS = [
  'Take short breaks every 45 to 60 minutes to stay focused.',
  'Split a big task into steps you can finish in one sitting.',
  'Start with the first item in your Top 3 before opening anything else.',
  'Look at the weekly workload and move work away from the busiest day.',
  'Silence notifications while the focus timer is running.',
  'Write down the next step before you stop, so restarting is easy.',
]

// Days with this many hours of due work are highlighted as crunch days.
const HEAVY_DAY_HOURS = 6

// "up 3" or "down 2" compared with the previous period of the same length.
function Change({ now, before, unit = '' }) {
  const diff = Math.round((now - before) * 10) / 10
  if (!diff) return <small className="text-muted">Same as the period before</small>
  return (
    <small className="text-muted">
      {diff > 0 ? '↑' : '↓'} {Math.abs(diff)}
      {unit} vs the period before
    </small>
  )
}

function Stat({ icon, color, label, value, children }) {
  return (
    <section className="card-soft stat">
      <span className="stat-icon" style={{ background: color }} aria-hidden="true">
        {icon}
      </span>
      <div>
        <div className="small fw-bold">{label}</div>
        <div className="stat-value">{value}</div>
        {children}
      </div>
    </section>
  )
}

function StressTrend({ points }) {
  if (points.length === 0) return <Empty>Check in for a few days to see your trend.</Empty>
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={points} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
        <CartesianGrid stroke="#efedfa" vertical={false} />
        <XAxis dataKey="date" tickFormatter={(d) => format(parseISO(d), 'MMM d')} fontSize={12} minTickGap={24} />
        <YAxis domain={[1, 5]} ticks={[1, 3, 5]} tickFormatter={(v) => ({ 1: 'Low', 3: 'Med', 5: 'High' })[v]} fontSize={12} />
        <Tooltip
          labelFormatter={(d) => format(parseISO(d), 'EEE, MMM d')}
          formatter={(v) => [`${v} (${stressInfo(v).label})`, 'Stress']}
        />
        <Area isAnimationActive={false} type="monotone" dataKey="level" stroke="#5a4fa8" strokeWidth={2} fill="#8b7fd6" fillOpacity={0.25} dot={{ r: 3 }} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

function SubjectProgress({ subjects }) {
  const total = subjects.reduce((sum, s) => sum + s.total, 0)
  if (total === 0) return <Empty>Add some tasks to see progress per subject.</Empty>
  const done = subjects.reduce((sum, s) => sum + s.done, 0)

  // One coloured slice per course for finished tasks, plus one pale slice for what is left.
  const slices = [
    ...subjects.map((s) => ({ name: s.name, value: s.done, color: s.color })),
    { name: 'Still to do', value: total - done, color: '#e8e5fb' },
  ].filter((s) => s.value > 0)

  return (
    <>
      <div className="ring-wrap">
        <ResponsiveContainer width="100%" height={190}>
          <PieChart>
            <Pie isAnimationActive={false} data={slices} dataKey="value" nameKey="name" innerRadius={62} outerRadius={88} startAngle={90} endAngle={-270}>
              {slices.map((s) => (
                <Cell key={s.name} fill={s.color} />
              ))}
            </Pie>
            <Tooltip formatter={(v) => `${v} tasks`} />
          </PieChart>
        </ResponsiveContainer>
        <div className="ring-center">{Math.round((done / total) * 100)}%</div>
      </div>
      <ul className="list-unstyled mb-0">
        {subjects.map((s) => (
          <li key={s.name} className="d-flex align-items-center small py-1">
            <span className="dot" style={{ background: s.color }} />
            <span className="me-auto">{s.name}</span>
            <span className="text-muted">
              {s.done}/{s.total} done
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}

function Workload({ days, overdue }) {
  const data = days.map((d) => ({ ...d, label: format(parseISO(d.day), 'EEE d') }))
  return (
    <>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid stroke="#efedfa" vertical={false} />
          <XAxis dataKey="label" fontSize={12} />
          <YAxis fontSize={12} unit="h" />
          <Tooltip formatter={(v, name, item) => [`${v} h in ${item.payload.count} task(s)`, 'Due']} />
          <Bar isAnimationActive={false} dataKey="hours" radius={[8, 8, 0, 0]}>
            {data.map((d) => (
              <Cell key={d.day} fill={d.hours >= HEAVY_DAY_HOURS ? '#e17093' : '#8b7fd6'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <p className="small text-muted mb-0">
        Pink bars are heavy days ({HEAVY_DAY_HOURS} hours or more).
        {overdue.count > 0 && ` You also have ${overdue.count} overdue task(s), about ${overdue.hours} h.`}
      </p>
    </>
  )
}

function StudyTip() {
  const [showAll, setShowAll] = useState(false)
  const tip = TIPS[new Date().getDate() % TIPS.length] // a different tip each day
  return (
    <section className="card-soft checkin-banner">
      <div className="d-flex flex-wrap align-items-center gap-3">
        <span className="text-primary">
          <Icon name="bulb" size={32} />
        </span>
        <div className="me-auto">
          <h2 className="h6 mb-1">Study Tip</h2>
          <div>{tip}</div>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowAll(!showAll)} aria-expanded={showAll}>
          {showAll ? 'Hide tips' : 'View Tips →'}
        </button>
      </div>
      {showAll && (
        <ul className="mt-3 mb-0">
          {TIPS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default function Analytics() {
  const [days, setDays] = useState(30)
  const { data, error, loading, reload } = useLoad(`/analytics?today=${todayKey()}&days=${days}`)

  const average = data?.current.avgStress
  const info = average ? stressInfo(Math.round(average)) : null

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
        <div>
          <h1 className="h3 mb-1">Your Progress</h1>
          <p className="text-muted mb-0">Small steps, big difference ♡</p>
        </div>
        <select className="form-select w-auto" value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Period">
          <option value={7}>Last 7 Days</option>
          <option value={30}>Last 30 Days</option>
          <option value={90}>Last 90 Days</option>
        </select>
      </div>

      <ErrorBox message={error} onRetry={reload} />
      {loading && !data && <Loading />}

      {data && (
        <div className="row g-3">
          <div className="col-md-4">
            <Stat icon="✔️" color="#d6f2e5" label="Tasks Completed" value={data.current.completed}>
              <Change now={data.current.completed} before={data.previous.completed} />
            </Stat>
          </div>
          <div className="col-md-4">
            <Stat icon="⏱️" color="#e8e5fb" label="Study Hours" value={`${data.current.studyHours} hrs`}>
              <small className="text-muted d-block">Estimated, from completed tasks</small>
              <Change now={data.current.studyHours} before={data.previous.studyHours} unit=" h" />
            </Stat>
          </div>
          <div className="col-md-4">
            <Stat icon={info?.emoji ?? '💭'} color="#ffeacc" label="Avg Stress Level" value={info?.label ?? 'No data'}>
              {average && <small className="text-muted">{average.toFixed(1)} out of 5</small>}
            </Stat>
          </div>
          <div className="col-xl-7">
            <section className="card-soft h-100">
              <div className="card-title-row">
                <h2>Stress Trend</h2>
              </div>
              <StressTrend points={data.stressTrend} />
            </section>
          </div>
          <div className="col-xl-5">
            <section className="card-soft h-100">
              <div className="card-title-row">
                <h2>Subject Progress</h2>
              </div>
              <SubjectProgress subjects={data.subjects} />
            </section>
          </div>
          <div className="col-lg-8">
            <section className="card-soft h-100">
              <div className="card-title-row">
                <h2>Workload: next 7 days</h2>
              </div>
              <Workload days={data.workload} overdue={data.overdue} />
            </section>
          </div>
          <div className="col-lg-4">
            <StreakCard streak={data.streak} week={data.week} />
          </div>
          <div className="col-12">
            <StudyTip />
          </div>
        </div>
      )}
    </>
  )
}
