import { useMemo, useState } from 'react'
import { useLiveTasks } from '../../lib/liveTasks'
import { planEntries, planRange, scheduleSeries, type PlanEntry } from '../../lib/learningPlan'
import { t } from '../../lib/i18n'
import { Button, ErrorText, Field, Input, Select } from '../../ui'
import type { Task } from '../../lib/types'
import { useToday } from '../useViews'
import { useViewerZone } from '../useViews'
import { PlanOccurrence, occurrenceState } from './PlanOccurrence'

const NO_TASKS: Task[] = []

export default function RecurringSchedule({ task, readOnly }: { task: Task; readOnly: boolean }) {
  const tasks = useLiveTasks() ?? NO_TASKS
  const today = useToday()
  const zone = useViewerZone()
  const series = useMemo(() => scheduleSeries(task, tasks), [task, tasks])
  const defaults = useMemo(() => planRange(series, tasks, today, zone), [series, tasks, today, zone])
  const [range, setRange] = useState<typeof defaults | null>(null)
  const [filter, setFilter] = useState('')
  const [open, setOpen] = useState(false)
  const [limit, setLimit] = useState(50)
  const [selected, setSelected] = useState<PlanEntry | null>(null)
  const shown = range ?? defaults
  const entries = useMemo(() => open ? series.filter((s) => !filter || s.id === filter)
    .flatMap((s) => planEntries(s, tasks, today, shown, zone))
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)) : [], [open, series, filter, tasks, today, shown, zone])
  if (!series.length) return null
  const valid = !!shown.from && !!shown.to && shown.from <= shown.to
  return (
    <section data-recurring-schedule className="border-t border-default pt-3">
      <Button variant="ghost" className="w-full justify-start" icon={open ? 'chevron-down' : 'chevron-right'} aria-expanded={open} onClick={() => setOpen(!open)}>{t('Recurring schedule')}</Button>
      {open && <div className="space-y-3 pt-2">
        <div className="grid grid-cols-2 gap-2">
          <Field label={t('From')}><Input type="date" value={shown.from} onChange={(e) => { setRange({ ...shown, from: e.target.value }); setLimit(50) }} /></Field>
          <Field label={t('To')}><Input type="date" value={shown.to} onChange={(e) => { setRange({ ...shown, to: e.target.value }); setLimit(50) }} /></Field>
        </div>
        {series.length > 1 && <Field label={t('Repeating task')}><Select value={filter} onChange={(e) => { setFilter(e.target.value); setLimit(50) }}>
          <option value="">{t('All repeating tasks')}</option>
          {series.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </Select></Field>}
        {!valid ? <ErrorText>{t('Choose a valid date range.')}</ErrorText> : <>
          <ul className="divide-y divide-default">
            {entries.slice(0, limit).map((e) => <li key={e.id}>
              <button className="flex min-h-11 w-full items-center gap-3 rounded-control px-2 py-2 text-start hover:bg-sunken" onClick={() => setSelected(e)}>
                <time className="shrink-0 text-meta tabular-nums text-muted">{e.date}</time>
                <span className={`min-w-0 flex-1 break-words text-body ${e.state === 'completed' ? 'text-muted line-through' : ''}`}>{e.task.title}</span>
                <span className="shrink-0 text-meta text-muted">{occurrenceState(e)}</span>
              </button>
            </li>)}
          </ul>
          {!entries.length && <p className="text-meta text-muted">{t('No occurrences in this range.')}</p>}
          {entries.length > limit && <Button variant="ghost" onClick={() => setLimit(limit + 50)}>{t('Show more')}</Button>}
        </>}
      </div>}
      {selected && <PlanOccurrence entry={selected} editable={!readOnly} onClose={() => setSelected(null)} />}
    </section>
  )
}
