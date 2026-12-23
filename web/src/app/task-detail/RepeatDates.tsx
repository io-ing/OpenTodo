import { useState } from 'react'
import { formatDateParts, logicalToday } from '../../lib/dates'
import { t } from '../../lib/i18n'
import { useSeriesRecords } from '../../lib/localData'
import { walkOccurrences } from '../../lib/occurrences'
import { firstOccurrence, parseRule, type Rule } from '../../lib/recurrence'
import { pieceRule, seriesBudget, type Budget } from '../../lib/recurring'
import type { Task } from '../../lib/types'
import { Button } from '../../ui'

/** Daily and weekly presets have no text editor until Custom is opened. */
export function SavedRepeatDates({ task }: { task: Task }) {
  const records = useSeriesRecords(task.id)
  const today = logicalToday()
  const parsed = parseRule(task.recurrence ?? '')
  if (!parsed.ok || task.completed_at || task.series_id) return null
  return <RepeatDates key={parsed.canonical} rule={parsed.rule} date={task.due?.date ?? firstOccurrence(parsed.rule, today)}
    today={today} budget={seriesBudget(task, records, task.due?.date, today)} />
}

/** The walker starts after the current occurrence. A capped page is never a total. */
export function RepeatDates({ rule, date, today, budget, renewal, clock }: {
  rule: Rule; date: string; today: string; budget: Budget; renewal?: boolean; clock?: string
}) {
  const [page, setPage] = useState(1)
  const bounded = pieceRule(rule, budget)
  const finite = !!(bounded.until || bounded.count)
  const limit = page * (finite ? 120 : 12)
  const preview = walkOccurrences(bounded, date, today, budget.taken, date, bounded.until || '9999-12-31', d => d, budget.except, limit - 1)
  if (bounded.until && date > bounded.until) return <p className="text-meta text-muted">{t('The end is before the start')}</p>
  const dates = [date, ...preview.dates]
  return (
    <div className="rounded-control bg-sunken px-3 py-2 text-meta tabular-nums" data-renewal-preview={renewal || undefined} data-recurrence-preview={!renewal || undefined}>
      <p className="mb-1 font-medium">{finite && !preview.capped ? t('All dates ({count})', { count: dates.length }) : t('Upcoming')}</p>
      <ul className={`max-h-40 overflow-y-auto ${clock ? '' : renewal ? 'grid grid-cols-[repeat(auto-fit,minmax(6rem,1fr))] gap-x-2' : 'grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-x-4'}`}>
        {dates.map(d => <li key={d} className="flex justify-between gap-1 py-0.5">
          <time dateTime={d}>{d}</time>
          {!renewal && <span className="text-muted">{formatDateParts(d, { weekday: 'short' })}</span>}
          {clock && <span>{clock}</span>}
        </li>)}
      </ul>
      {preview.capped && <Button size="sm" variant="ghost" onClick={() => setPage(n => n + 1)}>{t('Show more')}</Button>}
    </div>
  )
}
