import { describe, expect, it } from 'vitest'
import { planEntries, planRange, scheduleSeries } from './learningPlan'
import { occurrenceId } from './ids'
import { progressMap, progressOf, patchProgress } from './subtasks'
import type { Task } from './types'

const today = '2026-01-05'
function task(over: Partial<Task> = {}): Task {
  return { id: 's', project_id: 'p', parent_id: null, title: 'Training', priority: 4, position: 1, due: { date: today },
    start: null, deadline: null, recurrence: 'every week', series_id: null, completed_at: null, deleted_at: null, labels: [], created_at: 0, ...over } as Task
}
function record(date: string, over: Partial<Task> = {}): Task {
  return task({ id: occurrenceId('s', date), recurrence: null, series_id: 's', occurrence_date: date, due: { date }, completed_at: 1, ...over })
}

describe('complete learning plans', () => {
  it('shows every weekly and daily occurrence for a year, beyond 31', () => {
    const range = { from: today, to: '2027-01-04' }
    expect(planEntries(task(), [], today, range)).toHaveLength(53)
    expect(planEntries(task({ recurrence: 'every day' }), [], today, range)).toHaveLength(365)
  })
  it('fits history and the end of a finite series, keeping the final completed occurrence once', () => {
    const s = task({ recurrence: 'every week for 6 times' })
    const bounds = planRange([s], [], today)
    expect(bounds.to).toBe('2026-02-16')
    const done = task({ completed_at: 12 })
    expect(planEntries(done, [record(today)], today, { from: today, to: '2027-01-01' })).toHaveLength(1)
    const history = record('2025-03-03')
    expect(planRange([s], [history], today).from).toBe('2025-02-24')
  })
  it('keeps completed work at the planned date and includes skipped history', () => {
    const history = [record('2025-12-29', { completed_at: Date.UTC(2025, 11, 31) }), record('2025-12-22', { skipped: true })]
    const entries = planEntries(task(), history, today, { from: '2025-12-01', to: today })
    expect(entries.map((e) => [e.date, e.state])).toEqual([['2025-12-22', 'skipped'], ['2025-12-29', 'completed'], [today, 'current']])
  })
  it('moves an exception without drawing its old projection, and respects deleted records', () => {
    const exception = record('2026-01-12', { completed_at: null, due: { date: '2026-01-14' } })
    const entries = planEntries(task(), [exception, record('2025-12-29', { deleted_at: 2 })], today, { from: '2025-12-01', to: '2026-01-20' })
    expect(entries.map((e) => e.date)).toEqual([today, '2026-01-14', '2026-01-19'])
  })
  it('marks completion-relative future dates estimated', () => {
    const entries = planEntries(task({ recurrence: 'every week after completion' }), [], today, { from: today, to: '2026-01-20' })
    expect(entries[1].projection?.afterCompletion).toBe(true)
  })
  it('collects descendant series but not inherited occurrence records as subtasks or progress', () => {
    const parent = task({ id: 'parent', recurrence: null })
    const child = task({ parent_id: parent.id })
    const ordinary = task({ id: 'ordinary', parent_id: parent.id, recurrence: null, completed_at: 1 })
    const history = record('2025-12-29', { parent_id: parent.id })
    const tasks = [parent, child, ordinary, history]
    expect(scheduleSeries(parent, tasks).map((s) => s.id)).toEqual(['s'])
    expect(progressOf(parent, tasks)).toEqual({ done: 1, total: 2 })
    expect(progressMap(tasks).get(parent.id)).toEqual({ done: 1, total: 2 })
    expect(patchProgress(progressMap([parent, child]), [{ id: history.id, before: undefined, after: history }]).get(parent.id)).toEqual({ done: 0, total: 1 })
  })
})
