import { canonicalOf, parseRule } from './recurrence'
import type { Task } from './types'

/** Bind the first deadline on an open rule, then follow only matching ends. */
export function repeatDeadlinePatch(task: Task, deadline: string | null) {
  if (!task.recurrence || task.completed_at || task.series_id || deadline === task.deadline) return {}
  const parsed = parseRule(task.recurrence)
  if (!parsed.ok || parsed.rule.count || parsed.rule.until !== (task.deadline ?? null)) return {}
  return { recurrence: canonicalOf({ ...parsed.rule, until: deadline }) }
}
