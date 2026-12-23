import { addDaysISO, weekStartOf, type ResolvedDateTime } from './dates'
import { addMonths, fromISO, isValidDate } from './nlp/dates'
import { t } from './i18n'

export type TaskWindow = { start: string; deadline: string }

export function validDay(day: string) {
  return /^[1-9]\d{3}-\d\d-\d\d$/.test(day) && isValidDate(...fromISO(day))
}

export function validWindow(range: TaskWindow) {
  return validDay(range.start) && validDay(range.deadline) && range.start <= range.deadline
}

export function periods(today: string, prefs?: ResolvedDateTime) {
  const week = weekStartOf(today, prefs)
  const month = today.slice(0, 7) + '-01'
  const quarter = addMonths(month, -((fromISO(month)[1] - 1) % 3))
  const year = today.slice(0, 4) + '-01-01'
  const period = (label: string, start: string, months: number) => ({
    label, start, deadline: months ? addDaysISO(addMonths(start, months), -1) : addDaysISO(start, 6),
  })
  return [
    period(t('This week'), week, 0), period(t('Next week'), addDaysISO(week, 7), 0),
    period(t('This month'), month, 1), period(t('Next month'), addMonths(month, 1), 1),
    period(t('This quarter'), quarter, 3), period(t('Next quarter'), addMonths(quarter, 3), 3),
    period(t('This year'), year, 12), period(t('Next year'), addMonths(year, 12), 12),
  ]
}
