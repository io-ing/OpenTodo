import { useState } from 'react'
import type { PlanEntry } from '../../lib/learningPlan'
import { formatDate, formatInstant } from '../../lib/dates'
import { useTask } from '../../lib/localData'
import { recordDate, seriesRule } from '../../lib/recurring'
import { t } from '../../lib/i18n'
import { Button, Dialog } from '../../ui'
import { MoveOccurrenceDialog, actOnProjection } from '../calendar/occurrenceMenu'
import { act } from '../actionError'
import { setPanelTaskId } from '../panel'

export function occurrenceState(entry: PlanEntry): string {
  if (entry.projection?.afterCompletion) return t('Estimated')
  switch (entry.state) {
    case 'completed': return t('Completed')
    case 'skipped': return t('Skipped')
    case 'future': return t('Planned')
    case 'current': return t('Open', { context: 'state' })
  }
}

/** One inspectable occurrence, with the calendar's existing exception/Undo path. */
export function PlanOccurrence({ entry, editable, onClose }: { entry: PlanEntry; editable: boolean; onClose: () => void }) {
  const [moving, setMoving] = useState(false)
  const series = useTask(entry.seriesId)
  const fixed = !!series && !!seriesRule(series) && !seriesRule(series)?.afterCompletion
  const p = entry.projection ?? (fixed && entry.state === 'current' && entry.task.due ? {
    seriesId: entry.seriesId, occurrence: recordDate(entry.task) ?? entry.task.due.date, date: entry.date, time: entry.task.due.time,
  } : undefined)
  if (moving && p) return <MoveOccurrenceDialog p={p} onClose={onClose} />
  return (
    <Dialog title={entry.task.title || t('Untitled')} onClose={onClose}>
      <div className="space-y-4" data-plan-occurrence>
        <dl className="space-y-2 text-body">
          <div className="flex justify-between gap-4"><dt className="text-muted">{t('Planned date')}</dt><dd>{formatDate(entry.date, 'long')}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-muted">{t('Status')}</dt><dd>{occurrenceState(entry)}</dd></div>
          {entry.task.completed_at && <div className="flex justify-between gap-4"><dt className="text-muted">{t('Completed at')}</dt><dd>{formatInstant(entry.task.completed_at, 'long')}</dd></div>}
        </dl>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => { onClose(); setPanelTaskId(entry.projection ? entry.seriesId : entry.task.id, entry.projection?.occurrence) }}>{t('Open task')}</Button>
          {editable && fixed && p && <>
            <Button variant="secondary" onClick={() => setMoving(true)}>{t('Move to…')}</Button>
            <Button variant="ghost" onClick={() => act(actOnProjection(p.seriesId, p.occurrence, { kind: 'skip' }).then(onClose))}>{t('Skip this occurrence')}</Button>
          </>}
        </div>
      </div>
    </Dialog>
  )
}
