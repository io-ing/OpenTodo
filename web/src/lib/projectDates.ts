import { formatDate, type ResolvedDateTime } from './dates'
import { t } from './i18n'
import type { RowProperty, Task } from './types'

export function projectDates(task: Task, hidden: readonly RowProperty[] | undefined, prefs?: ResolvedDateTime) {
  const start = !hidden?.includes('start') && task.start && task.start !== 'someday' ? formatDate(task.start, 'compact', prefs) : ''
  const end = !hidden?.includes('deadline') && task.deadline ? formatDate(task.deadline, 'compact', prefs) : ''
  if (start && end) return start + ' → ' + end
  if (end) return t('Deadline') + ' ' + end
  return start ? t('Starts {date}', { date: start }) : null
}
