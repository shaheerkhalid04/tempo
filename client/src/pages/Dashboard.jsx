import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth.jsx'
import Calendar from '../components/Calendar.jsx'
import { Empty, ErrorBox, Loading } from '../components/States.jsx'
import StreakCard from '../components/StreakCard.jsx'
import TaskList from '../components/TaskList.jsx'
import UpcomingDeadlines from '../components/UpcomingDeadlines.jsx'
import { useLoad } from '../useLoad.js'
import { stressInfo, todayKey } from '../utils.js'

function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function StressChip({ checkin }) {
  const info = checkin && stressInfo(checkin.level)
  return (
    <Link to="/checkin" className="stress-chip">
      <span className="emoji" aria-hidden="true">
        {info ? info.emoji : '💭'}
      </span>
      <span>
        <small className="d-block">Today&apos;s Stress Level</small>
        <strong>{info ? info.label : 'Not checked in'}</strong>
      </span>
    </Link>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  // Bumping this number reloads both the dashboard and the calendar.
  const [refreshKey, setRefreshKey] = useState(0)
  const refresh = () => setRefreshKey((k) => k + 1)
  const { data, error, loading, reload } = useLoad(`/dashboard?today=${todayKey()}`, refreshKey)

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
        <div>
          <h1 className="h3 mb-1">
            {greeting()}, {user.name.split(' ')[0]}!
          </h1>
          <p className="text-muted mb-0">Plan. Focus. Breathe. ♡</p>
        </div>
        {data && <StressChip checkin={data.checkin} />}
      </div>

      <ErrorBox message={error} onRetry={reload} />
      {loading && !data && <Loading />}

      {data && (
        <div className="row g-3">
          <div className="col-xl-6">
            <section className="card-soft h-100">
              <div className="card-title-row">
                <h2>Today&apos;s Top 3</h2>
                <Link to="/planner" className="small">
                  Open planner
                </Link>
              </div>
              {data.top3.length === 0 && (
                <Empty>
                  Nothing pending. <Link to="/planner">Add a task</Link> to get started.
                </Empty>
              )}
              <TaskList tasks={data.top3} onChange={refresh} />
              {data.doneToday.length > 0 && (
                <>
                  <h3 className="h6 mt-3 mb-1">Completed today</h3>
                  <TaskList tasks={data.doneToday} onChange={refresh} />
                </>
              )}
            </section>
          </div>
          <div className="col-xl-6">
            <Calendar refreshKey={refreshKey} onChange={refresh} />
          </div>
          <div className="col-md-8">
            <section className="card-soft checkin-banner">
              <h2 className="h5">{data.checkin ? 'Thanks for checking in' : '⭐ Take a Stress Check-in'}</h2>
              <p>{data.checkin ? 'You can update it any time today.' : 'How are you feeling today?'}</p>
              <Link to="/checkin" className="btn btn-primary">
                {data.checkin ? 'Edit check-in' : 'Check In →'}
              </Link>
            </section>
          </div>
          <div className="col-md-4">
            <StreakCard streak={data.streak} week={data.week} />
          </div>
          <div className="col-12">
            <UpcomingDeadlines
              tasks={data.upcoming}
              action={
                <Link to="/planner" className="small">
                  View all →
                </Link>
              }
            />
          </div>
        </div>
      )}
    </>
  )
}
