import { useState } from 'react'
import { daysInMonth, logicalToday } from '../../lib/dates'
import { t } from '../../lib/i18n'
import { useLoadedReminderRows, useSeriesRecords } from '../../lib/localData'
import { RepeatDates } from './RepeatDates'
import { parseRule } from '../../lib/recurrence'
import { seriesBudget } from '../../lib/recurring'
import type { Task } from '../../lib/types'
import { renewalUndoable } from '../../lib/renewalUndoable'
import { Button, ErrorText, Field, Input, Select, Switch } from '../../ui'
import { DEFAULT_REMINDER_TIME } from '../../lib/reminderTime'
import { ordinal } from './renewalInterval'
import { actionErrorMessage } from '../actionError'
import { withUndoToast } from '../undoable'

/** Renewal dates use the series' own calendar day, including for a zoned task. */
export default function RenewalDates({ task, interval }: { task: Task; interval: number }) {
  const today = logicalToday()
  const current = parseRule(task.recurrence ?? '')
  const end = current.ok ? current.rule.until ?? '' : ''
  const [anchor, setDate] = useState(task.due?.date ?? today)
  const [annualDay, setAnnualDay] = useState(anchor.slice(5))
  const [notify, setNotify] = useState(interval !== 12)
  const [until, setUntil] = useState(task.recurrence ? end : task.deadline ?? '')
  const [months, choose] = useState(interval)
  const yearly = months === 12
  const loaded = useLoadedReminderRows(yearly ? task.id : null)
  const reminded = loaded?.rows.some(r => !r.deleted_at && r.kind === 'relative' && r.offset_minutes === 0)
  const alert = yearly && (notify || reminded)
  const clock = task.due?.time ?? DEFAULT_REMINDER_TIME
  const [month, day] = annualDay.split('-').map(Number)
  const keepAnchor = interval === 12 && task.due?.date.slice(5) === annualDay
  const start = task.start && task.start !== 'someday' && task.start > today ? task.start : today
  let year = Number(start.slice(0, 4)) + Number(annualDay < start.slice(5))
  while (day > daysInMonth(year, month)) year++
  const date = yearly && !keepAnchor ? year + '-' + annualDay : anchor
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const records = useSeriesRecords(task.id)
  const base = months === 1 ? 'every ' + ordinal(Number(date.slice(8))) : months === 12 ? 'every year' : `every ${months} months`
  const input = base + (until ? ' until ' + until : '')
  const parsed = parseRule(input)
  const budget = seriesBudget(task, records, task.due?.date, today)
  const invalid = date.length > 10 || until.length > 10 ? t('The dates changed. Review the range again.')
    : until && until < date ? t('The end is before the start')
    : task.start && task.start !== 'someday' && date && date < task.start ? t('The start must be on or before the due date.') : ''
  const firstYear = Number(date.slice(0, 4))
  const yearEnds = Array.from({ length: Math.min(101, 10000 - firstYear) }, (_, i) => (firstYear + i) + '-12-31')
  const pad = (n: number) => String(n).padStart(2, '0')
  const addAlert = !!alert && !reminded
  const changed = addAlert || interval !== months || task.due?.date !== date || until !== end
  async function apply() {
    if (!date || !months || invalid || saving || !parsed.ok) return
    setSaving(true)
    try { await withUndoToast(renewalUndoable(task, date, input, addAlert)) }
    catch (err) { setError(actionErrorMessage(err)) }
    finally { setSaving(false) }
  }
  return (
    <div className="space-y-2" data-renewal>
      <div className="grid grid-cols-4 gap-1">
        {[1, 3, 6, 12].map((n, i) => <button key={n} type="button" data-months={n} aria-pressed={months === n}
          className="min-h-9 rounded-control bg-sunken px-1 text-meta hover:bg-hover aria-pressed:bg-accent-soft aria-pressed:text-accent"
          onClick={() => { choose(n); setError('') }}>
          {[t('Every month'), t('Every quarter'), t('Every {n, plural, one {# month} other {# months}}', { n: 6 }), t('Every year')][i]}
        </button>)}
      </div>
      {!!months && <>
        {yearly ? <>
          <div className="grid grid-cols-[1fr_1fr_1.65fr] gap-2" data-annual>
            <Field label={t('Month')}><Select className="min-w-0 px-1" value={month} onChange={e => {
              const m = Number(e.target.value)
              setAnnualDay(pad(m) + '-' + pad(Math.min(day, daysInMonth(2000, m))))
              setError('')
            }}>{Array.from({ length: 12 }, (_, i) => <option key={i}>{i + 1}</option>)}</Select></Field>
            <Field label={t('Day')}><Select className="min-w-0 px-1" value={day} onChange={e => {
              setAnnualDay(pad(month) + '-' + pad(Number(e.target.value)))
              setError('')
            }}>{Array.from({ length: daysInMonth(2000, month) }, (_, i) => <option key={i}>{i + 1}</option>)}</Select></Field>
            <Field label={t('Through year')}><Select className="min-w-0 px-1" data-end-year value={until} onChange={e => { setUntil(e.target.value); setError('') }}>
              <option value="">{t('No end date')}</option>
              {until && !yearEnds.includes(until) && <option value={until}>{until}</option>}
              {yearEnds.map(end => <option key={end} value={end}>{end.slice(0, 4)}</option>)}
            </Select></Field>
          </div>
          <Switch label={t('Remind me') + ' · ' + clock + (task.due?.tz ? ' ' + task.due.tz : '')}
            checked={!!alert} disabled={!!reminded || loaded?.taskId !== task.id} onChange={setNotify} />
        </> : <div className="grid grid-cols-2 gap-2">
          <Field label={t('Do on')}><Input type="date" max="9999-12-31" className="w-full min-w-0 px-1" required value={date}
            onChange={e => { setDate(e.target.value); setError('') }} /></Field>
          <Field label={t('Ends')}><Input type="date" max="9999-12-31" className="w-full min-w-0 px-1" min={date} value={until}
            onChange={e => { setUntil(e.target.value); setError('') }} /></Field>
        </div>}
        {yearly && task.deadline && <Field label={t('Custom end date')}><Input type="date" min={date} max="9999-12-31" value={until}
          onChange={e => { setUntil(e.target.value); setError('') }} /></Field>}
        {task.deadline && <div className="flex flex-wrap gap-1">
          <Button size="sm" variant={until === task.deadline ? 'secondary' : 'ghost'} aria-pressed={until === task.deadline}
            disabled={task.deadline < date} onClick={() => setUntil(task.deadline!)}>{t('Follow task deadline')} · {task.deadline}</Button>
          <Button size="sm" variant={until ? 'ghost' : 'secondary'} aria-pressed={!until} onClick={() => setUntil('')}>{t('Repeat forever')}</Button>
        </div>}
        {(invalid || error) && <ErrorText>{invalid || error}</ErrorText>}
        {date && parsed.ok && !invalid && <RepeatDates key={input + date} rule={parsed.rule} date={date} today={today}
          budget={budget} renewal clock={alert ? clock : undefined} />}
        <div className="flex items-center justify-end gap-2">
          {!task.deadline && !yearly && until && <Button size="sm" variant="ghost" onClick={() => { setUntil(''); setError('') }}>{t('No end date')}</Button>}
          <Button size="sm" variant="primary" data-apply-renewal disabled={(yearly && loaded?.taskId !== task.id) || !date || !!invalid || !parsed.ok || !changed || saving} onClick={() => void apply()}>{t('Apply')}</Button>
        </div>
      </>}
    </div>
  )
}
