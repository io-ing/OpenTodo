import { parseRule } from '../../lib/recurrence'
import type { Task } from '../../lib/types'

export const ordinal = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`

export function renewalInterval(task: Task) {
  if (!task.recurrence) return 0
  const read = parseRule(task.recurrence)
  if (!read.ok || read.rule.count || read.rule.afterCompletion) return null
  const rule = read.rule
  if (rule.kind === 'monthDay' && rule.monthDay === Number(task.due?.date.slice(8))) return 1
  if (rule.kind === 'interval') {
    if (rule.unit === 'year' && rule.interval === 1) return 12
    if (rule.unit === 'month' && [1, 3, 6, 12].includes(rule.interval)) return rule.interval
  }
  return null
}
