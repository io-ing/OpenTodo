// Complete learning plans: derived display data only. Occurrence actions still use
// the calendar's op writers; viewing a plan never materialises future tasks.
import { addDaysISO, daysBetweenISO, localDueOf } from './dates'
import { occurrencesInRange, type Projection } from './occurrences'
import { moveDates, recordDate, seriesRule } from './recurring'
import { spanOf } from './timeline'
import type { Task } from './types'

export interface PlanRange { from: string; to: string }
export interface PlanEntry {
  id: string
  seriesId: string
  date: string
  task: Task
  state: 'completed' | 'skipped' | 'current' | 'future'
  projection?: Projection
}

/** Every occurrence in a range; the rule's own maximum count is 10,000. */
export function planEntries(series: Task, records: readonly Task[], today: string, range: PlanRange, zone?: string): PlanEntry[] {
  const history = records.filter((r) => r.series_id === series.id && !r.deleted_at)
  const entries: PlanEntry[] = history.map((task) => ({
    id: task.id, seriesId: series.id, task,
    date: task.due ? localDueOf(task.due, zone).date : recordDate(task) ?? '',
    state: task.skipped ? 'skipped' : task.completed_at ? 'completed' : 'current',
  }))
  // The last completion can leave both a completed series and its last record.
  const current = series.due ? localDueOf(series.due, zone).date : ''
  if (current && !history.some((r) => recordDate(r) === series.due?.date)) {
    entries.push({ id: series.id, seriesId: series.id, task: series, date: current, state: series.completed_at ? 'completed' : 'current' })
  }
  const { projections } = occurrencesInRange(series, records, today, range.from, range.to, zone, Math.max(10000, daysBetweenISO(series.due?.date ?? range.from, range.to) + 1, daysBetweenISO(range.from, range.to) + 1))
  for (const p of projections) {
    entries.push({
      id: p.id, seriesId: series.id, date: p.date, state: 'future', projection: p,
      task: { ...series, ...moveDates(series, p.occurrence, today), id: p.id, completed_at: null },
    })
  }
  return entries.filter((e) => {
    const span = spanOf(e.task, today, zone)
    return span ? span.to >= range.from && span.from <= range.to : e.date >= range.from && e.date <= range.to
  }).sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
}

/** Dated work and history bound the overview; only infinite series need a horizon. */
export function planRange(tasks: readonly Task[], records: readonly Task[], today: string, zone?: string): PlanRange {
  const dates: string[] = []
  const ids = new Set(tasks.map((t) => t.id))
  for (const task of [...tasks, ...records.filter((r) => r.series_id && ids.has(r.series_id))]) {
    if (task.deleted_at) continue
    const s = spanOf(task, today, zone)
    if (s) dates.push(s.from, s.to)
  }
  for (const task of tasks) {
    const rule = seriesRule(task)
    if (!rule || !task.due) continue
    if (rule.until) dates.push(rule.until)
    else if (rule.count) {
      const projected = occurrencesInRange(task, records, today, task.due.date, '9999-12-31', zone, 10000).projections
      if (projected.length) dates.push(projected[projected.length - 1].date)
    } else dates.push(addDaysISO(today, 365))
  }
  dates.sort()
  return dates.length ? { from: addDaysISO(dates[0], -7), to: addDaysISO(dates[dates.length - 1], 7) }
    : { from: addDaysISO(today, -7), to: addDaysISO(today, 28) }
}

/** Series owned by this task or its descendants, without treating records as children. */
export function scheduleSeries(task: Task, tasks: readonly Task[]): Task[] {
  const descendants = new Set([task.id])
  const children = new Map<string, Task[]>()
  for (const row of tasks) {
    if (!row.parent_id || row.series_id || row.deleted_at) continue
    const list = children.get(row.parent_id) ?? []
    list.push(row)
    children.set(row.parent_id, list)
  }
  const pending = [task.id]
  for (let i = 0; i < pending.length; i++) {
    for (const child of children.get(pending[i]) ?? []) {
      if (descendants.has(child.id)) continue
      descendants.add(child.id)
      pending.push(child.id)
    }
  }
  return tasks.filter((r) => descendants.has(r.id) && !r.deleted_at && !r.series_id && !!r.recurrence)
}
