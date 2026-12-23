import { useState } from 'react'
import { formatDate, formatTime, localDueOf } from '../../lib/dates'
import { t } from '../../lib/i18n'
import type { Task } from '../../lib/types'
import { estimateUndoable, recurrenceUndoable } from '../../lib/undoActions'
import { Button, Icon } from '../../ui'
import { act } from '../actionError'
import { useDateTimeFormat } from '../DateTimePrefsProvider'
import { EstimateField } from '../EstimateField'
import { calendarEditWithUndo, deadlineWithUndo, setDueWithUndo } from '../undoable'
import { useViewerZone } from '../useViews'
import { RangeCalendar } from './RangeCalendar'
import { WhenControl } from './WhenControl'

type Field = 'range' | 'start' | 'due' | 'deadline' | 'repeat' | 'reminders' | 'estimate'

/** Project planning starts with the window. Each other picker edits only its own field. */
export function ProjectSchedule({ task }: { task: Task }) {
  const [field, setField] = useState<Field>('range')
  const { resolved } = useDateTimeFormat()
  const due = localDueOf(task.due, useViewerZone())
  const day = (iso?: string | null) => iso ? formatDate(iso, 'compact', resolved) : '—'
  const clear: Partial<Record<Field, () => Promise<unknown>>> = {
    start: task.start ? () => calendarEditWithUndo(task.id, { start: null }) : undefined,
    due: task.due ? () => setDueWithUndo(task.id, null) : undefined,
    deadline: task.deadline ? () => deadlineWithUndo(task.id, null) : undefined,
    repeat: task.recurrence ? () => recurrenceUndoable(task.id, null) : undefined,
    estimate: task.estimate_minutes != null ? () => estimateUndoable(task.id, null) : undefined,
  }
  const remove = clear[field]
  const dates = [
    ['start', t('Start date'), task.start === 'someday' ? t('Someday') : day(task.start)],
    ['due', t('Do on'), due?.time ? day(due.date) + ' ' + formatTime(due.time, resolved) : day(due?.date)],
    ['deadline', t('Deadline'), day(task.deadline)],
  ] as const
  const tools = [
    ['range', t('Date range'), 'calendar-range'], ['repeat', t('Repeat'), 'repeat'],
    ['reminders', t('Reminders'), 'alarm-clock'], ['estimate', t('Estimate'), 'clock'],
  ] as const
  return (
    <div className="flex h-full min-h-0 flex-col gap-3" data-project-schedule>
      <div className="grid grid-cols-3 gap-1">
        {dates.map(([id, label, value]) => (
          <button key={id} type="button" data-schedule-field={id} aria-pressed={field === id} onClick={() => setField(id)}
            className="min-w-0 rounded-control border border-default px-1 py-1.5 text-meta hover:bg-hover aria-pressed:border-accent aria-pressed:bg-accent-soft">
            <span className="block text-muted">{label}</span>
            <span className="font-medium tabular-nums">{value}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1">
        {tools.map(([id, label, icon]) => (
          <button key={id} type="button" data-schedule-field={id} aria-pressed={field === id} onClick={() => setField(id)}
            className="touch-target inline-flex items-center gap-1 rounded-control px-1.5 py-1 text-meta text-muted hover:bg-hover aria-pressed:bg-sunken aria-pressed:text-accent">
            <Icon name={icon} size="xs" />{label}
          </button>
        ))}
      </div>
      <div key={field} data-schedule-body className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-1 py-1">
        {field === 'range' ? <RangeCalendar task={task} /> : field === 'estimate' ? (
          <EstimateField task={task} />
        ) : <WhenControl task={task} segment={field} />}
        {remove && <Button size="sm" variant="ghost" onClick={() => act(remove())}>{t('Clear')}</Button>}
      </div>
    </div>
  )
}
