import { composing } from '../../lib/composeKey'
import { useState } from 'react'
import { t } from '../../lib/i18n'
import { periods, validWindow, type TaskWindow } from '../../lib/rangePeriods'
import { useResetOnChange } from '../../lib/useResetOnChange'
import { Button, ErrorText, Icon, IconButton, Input } from '../../ui'
import { useToday } from '../useViews'
import { useDateTimeFormat } from '../DateTimePrefsProvider'
import { CalendarGrid } from './DateField'

const isoFormat = 'YYYY-MM-DD'

export function WindowPicker({ value, due, onPick }: {
  value: TaskWindow
  due?: string
  onPick: (range: TaskWindow) => void
}) {
  const { resolved } = useDateTimeFormat()
  const today = useToday()
  const [draft, setDraft] = useState<TaskWindow | null>(null)
  const [first, setFirst] = useState('')
  const [error, setError] = useState('')
  const [anchor, setAnchor] = useState('')
  useResetOnChange([value.start, value.deadline], () => { setDraft(null); setFirst(''); setError('') })
  const shown = draft ?? (first ? { start: first, deadline: '' } : value)
  function reset() {
    setFirst('')
    setDraft(null)
    setError('')
  }
  function commit({ start, deadline }: TaskWindow, jump = false) {
    if (!validWindow({ start, deadline })) return setError(t('Choose a valid date range.'))
    if (due && start > due) return setError(t('The start must be on or before the due date.'))
    reset()
    if (jump) setAnchor(start)
    onPick({ start, deadline })
  }
  function pick(day: string) {
    if (first) {
      if (day < first) return setError(t('The end is before the start'))
      commit({ start: first, deadline: day })
      return
    }
    if (due && day > due) return setError(t('The start must be on or before the due date.'))
    setError('')
    setDraft(null)
    setFirst(day)
  }
  function field(id: keyof TaskWindow, label: string) {
    return <Input aria-label={label} placeholder={isoFormat} autoComplete="off" className="min-w-0 px-1 text-center tabular-nums"
      data-range-input={id} value={shown[id]} onChange={e => {
        setDraft({ ...shown, [id]: e.target.value.trim() })
        setFirst('')
        setError('')
      }} onKeyDown={e => {
        if (composing(e)) return
        if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); commit(shown, true) }
        if (e.key === 'Escape' && draft) { e.stopPropagation(); reset() }
      }} />
  }
  return (
    <div data-range-calendar className="space-y-2">
      <div className="grid grid-cols-4 gap-1" data-periods>
        {periods(today, resolved).map(period => <button key={period.start + period.label} type="button"
          aria-pressed={period.start === shown.start && period.deadline === shown.deadline}
          className="rounded-control bg-sunken px-1 py-1 text-meta hover:bg-hover aria-pressed:bg-accent-soft aria-pressed:text-accent pointer-coarse:min-h-10"
          onClick={() => commit(period, true)}>{period.label}</button>)}
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1">
        {field('start', t('Start date'))}<Icon name="arrow-right" size="xs" />{field('deadline', t('Deadline'))}
      </div>
      <div className="flex min-h-9 items-center justify-between gap-2 text-meta" aria-live="polite">
        <span className="font-medium text-accent">{draft ? t('Date range') : first ? t('Set a deadline') : t('Set a start')}</span>
        <div className="flex items-center">
          {(first || draft) && <Button variant="ghost" size="sm" onClick={reset}>{t('Cancel')}</Button>}
          {draft && <IconButton icon="check" variant="primary" size="sm" label={t('Apply')} onClick={() => commit(draft, true)} />}
        </div>
      </div>
      {error && <ErrorText>{error}</ErrorText>}
      <CalendarGrid key={anchor} prefs={resolved} value={first || value.start || value.deadline || null}
        rangeEnd={first ? undefined : value.deadline || undefined} onPick={pick}
        marked={due ? { date: due, label: t('Do on') } : undefined} />
    </div>
  )
}
