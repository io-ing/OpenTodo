import { lazy } from '../../lib/lazy'
import { Suspense, useState } from 'react'
import { localDueOf } from '../../lib/dates'
import type { TaskWindow } from '../../lib/rangePeriods'
import type { Task } from '../../lib/types'
import { useResetOnChange } from '../../lib/useResetOnChange'
import { reportActionError } from '../actionError'
import { calendarEditWithUndo } from '../undoable'
import { useViewerZone } from '../useViews'

const WindowPicker = lazy(() => import('../datetime/WindowPicker').then(m => ({ default: m.WindowPicker })))

export function RangeCalendar({ task }: { task: Task }) {
  const due = localDueOf(task.due, useViewerZone())
  // Keep both endpoints painted until the local query delivers the committed range.
  const [pending, setPending] = useState<TaskWindow | null>(null)
  useResetOnChange([task.id, task.start, task.deadline], () => setPending(null))
  function save(range: TaskWindow) {
    setPending(range)
    calendarEditWithUndo(task.id, range).catch(err => {
      setPending(current => current === range ? null : current)
      reportActionError(err)
    })
  }
  const value = pending ?? { start: task.start === 'someday' ? '' : task.start ?? '', deadline: task.deadline ?? '' }
  return <Suspense fallback={<div className="min-h-64" />}><WindowPicker key={task.id} value={value} due={due?.date} onPick={save} /></Suspense>
}
