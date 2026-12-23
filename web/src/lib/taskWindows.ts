import { useLiveQuery } from 'dexie-react-hooks'
import { localDueOf } from './dates'
import { repeatDeadlinePatch } from './repeatDeadline'
import { db } from './db'
import { t } from './i18n'
import { canEditTask, membershipMap } from './sharing'
import type { Membership, Task } from './types'
import { validWindow, type TaskWindow } from './rangePeriods'
import { applyBatch } from './undo'

export function windowOf(task: Task): TaskWindow | null {
  const range = { start: task.start ?? '', deadline: task.deadline ?? '' }
  return validWindow(range) ? range : null
}

export function skipReason(task: Task, range: TaskWindow, members: Map<string, Membership>, zone: string) {
  if (!canEditTask(task, members)) return t('Read-only')
  if (task.deleted_at || task.series_id || task.completed_at) return t('Skipped')
  if (task.start === range.start && task.deadline === range.deadline) return t('No changes')
  const due = localDueOf(task.due, zone)
  if (due && range.start > due.date) return t('The start must be on or before the due date.')
  return null
}

/** Only write reviewed rows. A live edit between preview and confirmation must not be overwritten. */
export async function applyWindow(rows: Task[], range: TaskWindow, zone: string, parentId?: string) {
  if (!validWindow(range)) throw new Error(t('Choose a valid date range.'))
  const members = await membershipMap()
  if (parentId) {
    const parent = await db.tasks.get(parentId)
    if (!parent || parent.deleted_at || !canEditTask(parent, members) || parent.start !== range.start || parent.deadline !== range.deadline) {
      throw new Error(t('The dates changed. Review the range again.'))
    }
  }
  const tasks = await db.tasks.bulkGet(rows.map(row => row.id))
  const changes = tasks.map((task, i) => {
    const old = rows[i]
    if (!task || task.recurrence !== old.recurrence || task.start !== old.start || task.deadline !== old.deadline || task.project_id !== old.project_id ||
        (parentId && task.parent_id !== parentId) || skipReason(task, range, members, zone)) {
      throw new Error(t('The dates changed. Review the range again.'))
    }
    return { entity: 'task' as const, entityId: task.id, patch: { ...range, ...repeatDeadlinePatch(task, range.deadline) }, base: { recurrence: task.recurrence, start: task.start ?? null, deadline: task.deadline ?? null } }
  })
  return applyBatch(changes, { source: 'bulk', label: t('Rescheduled') })
}

export function useWindowTasks(ids: readonly string[], parentId?: string) {
  return useLiveQuery(async () => {
    const parent = parentId ? await db.tasks.get(parentId) : null
    const tasks = parentId
      ? await db.tasks.where('parent_id').equals(parentId).filter(t => !t.deleted_at && !t.completed_at && !t.series_id).sortBy('position')
      : (await db.tasks.bulkGet([...ids])).filter((t): t is Task => !!t && !t.deleted_at)
    return { tasks, members: await membershipMap(), source: parent && !parent.deleted_at ? windowOf(parent) : null }
  }, [ids, parentId])
}
