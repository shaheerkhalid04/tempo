import { differenceInCalendarDays, format, parseISO } from 'date-fns'

// Dates travel between browser and server as YYYY-MM-DD strings.
export const toKey = (date) => format(date, 'yyyy-MM-dd')
export const todayKey = () => toKey(new Date())

export const daysLeft = (dueDate) => differenceInCalendarDays(parseISO(dueDate), new Date())

export function daysLeftLabel(dueDate) {
  const days = daysLeft(dueDate)
  if (days < 0) return `${-days} ${days === -1 ? 'day' : 'days'} overdue`
  if (days === 0) return 'Due today'
  if (days === 1) return '1 day left'
  return `${days} days left`
}

export function dueLabel(dueDate) {
  const days = daysLeft(dueDate)
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days > 1 && days < 7) return format(parseISO(dueDate), 'EEEE')
  return format(parseISO(dueDate), 'MMM d')
}

export const capitalize = (word) => word.charAt(0).toUpperCase() + word.slice(1)

export const STRESS_LEVELS = [
  { level: 1, label: 'Very low', emoji: '😄' },
  { level: 2, label: 'Low', emoji: '🙂' },
  { level: 3, label: 'Moderate', emoji: '😐' },
  { level: 4, label: 'High', emoji: '😟' },
  { level: 5, label: 'Very high', emoji: '😫' },
]

export const stressInfo = (level) => STRESS_LEVELS[level - 1]
