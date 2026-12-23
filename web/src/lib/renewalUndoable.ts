import { db } from './db'
import { t } from './i18n'
import { editRedirected, planRecurrence, planReminders } from './ops'
import { seriesDateRefusal } from './seriesDates'
import type { Task } from './types'
import { seriesEditUndoable, type UndoableResult } from './undoActions'

/** Save the selected execution day and its interval in the same undo step. */
export async function renewalUndoable(previous: Task, date: string, input: string, addAlert = false): Promise<UndoableResult> {
  const task = await db.tasks.get(previous.id)
  if (!task || task.deleted_at || task.completed_at || task.series_id || task.recurrence !== previous.recurrence ||
      task.deadline !== previous.deadline || task.due?.date !== previous.due?.date || editRedirected(task.id)) {
    throw new Error(t('The dates changed. Review the range again.'))
  }
  if (task.start && task.start !== 'someday' && task.start > date) throw new Error(t('The start must be on or before the due date.'))
  const due = { ...task.due, date }
  const refused = await seriesDateRefusal(task.id, due)
  if (refused) throw new Error(refused)
  const plan = planRecurrence({ ...task, due }, input)
  if (!plan.ok) throw new Error(plan.error)
  const patch = { recurrence: plan.rule, due }
  const existing = addAlert && await db.reminders.where('task_id').equals(task.id)
    .filter(r => !r.deleted_at && r.kind === 'relative' && r.offset_minutes === 0).first()
  const reminders = addAlert && !existing ? planReminders(task.id, due, [{ kind: 'offset', minutes: 0 }]) : []
  return seriesEditUndoable(task.id, patch, t('Task updated'), reminders)
}
