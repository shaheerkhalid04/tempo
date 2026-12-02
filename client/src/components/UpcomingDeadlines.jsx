import { format, parseISO } from 'date-fns'
import { daysLeftLabel } from '../utils.js'
import Icon from './Icons.jsx'
import { Empty } from './States.jsx'

export default function UpcomingDeadlines({ tasks, action }) {
  return (
    <section className="card-soft">
      <div className="card-title-row">
        <h2>Upcoming Deadlines</h2>
        {action}
      </div>
      {tasks.length === 0 && <Empty>No upcoming deadlines. Enjoy the calm.</Empty>}
      {tasks.map((task) => (
        <div key={task.id} className="deadline-row">
          <span className="text-primary">
            <Icon name="planner" />
          </span>
          <span className="deadline-date">{format(parseISO(task.due_date), 'MMM dd')}</span>
          <span className="deadline-title">{task.title}</span>
          <span className="pill pill-medium">{daysLeftLabel(task.due_date)}</span>
        </div>
      ))}
    </section>
  )
}
