export default function StreakCard({ streak, week }) {
  const max = Math.max(1, ...week.map((d) => d.count))
  return (
    <section className="card-soft h-100">
      <div className="card-title-row">
        <h2>Study Streak</h2>
      </div>
      <div className="stat-value">
        <span aria-hidden="true">🔥 </span>
        {streak} {streak === 1 ? 'day' : 'days'}
      </div>
      <small className="text-muted">Tasks finished in the last 7 days</small>
      <div className="streak-bars" aria-hidden="true">
        {week.map((d) => (
          <span
            key={d.day}
            className={d.count ? 'active' : ''}
            style={{ height: `${(d.count / max) * 100}%` }}
            title={`${d.day}: ${d.count}`}
          />
        ))}
      </div>
    </section>
  )
}
