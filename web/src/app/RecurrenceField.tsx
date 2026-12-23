import { Button, ErrorText, Icon } from '../ui'
import { keysOf } from '../lib/shortcuts'
import { Tooltip } from '../ui'
import { Suspense, useEffect, useMemo, useState } from 'react'
import { lazy } from '../lib/lazy'
import { useSeriesRecords } from '../lib/localData'
import { formatShort, logicalToday, weekday } from '../lib/dates'
import { habitRule } from '../lib/habits'
import { detachOccurrence } from '../lib/ops'
import { skipOccurrence, recurrenceUndoable } from '../lib/undoActions'
import { canonicalOf, firstOccurrence, parseRule, previewOccurrences, RULE_SUGGESTIONS } from '../lib/recurrence'
import { loadQuickAddSettings, resolveDayMonthOrder, resolveLanguages } from '../lib/nlp'
import { ruleFromText, type RepeatPhraseContext } from '../lib/nlp/repeatPhrase'
import { ruleWords } from '../lib/recurrenceWords'
import { useDateTimeFormat } from './DateTimePrefsProvider'
import { seriesBudget } from '../lib/recurring'
import { RepeatDates } from './task-detail/RepeatDates'
import type { Task } from '../lib/types'
import { preferredLanguages, t, useLanguageVersion } from '../lib/i18n'
import { act } from './actionError'
import { composing } from '../lib/composeKey'
// The habit section loads with the first habit (habits-home): none of it is on the first load.
const HabitSection = lazy(() => import('./habits/HabitSection').then((m) => ({ default: m.HabitSection })))


/**
 * The detail panel's recurrence controls (OpenSpec change recurring-tasks): the
 * rule with suggestions and validation, a live preview of upcoming
 * occurrences computed locally (works offline), and Skip / This occurrence only.
 * For a calendar rule it also offers "Track as a habit" and, for a habit, the
 * streak and the month history (OpenSpec change habits, design D5), all derived
 * from the records already on the device.
 */
/**
 * How the field reads a typed rule (repeat-field-language): the stored English
 * grammar, then quick add's repeat phrases in the same languages quick add reads.
 */
function useRepeatLanguages(today: string): RepeatPhraseContext {
  const { prefs, resolved } = useDateTimeFormat()
  const language = useLanguageVersion()
  return useMemo(() => {
    const settings = loadQuickAddSettings()
    const langs = preferredLanguages()
    return { languages: resolveLanguages(settings, langs), today, dayMonthOrder: resolveDayMonthOrder(settings, langs, prefs), weekStart: resolved.weekStart }
  }, [today, prefs, resolved, language]) // eslint-disable-line react-hooks/exhaustive-deps -- the interface language decides the languages read
}

// What Skip and This occurrence only do: their tooltips, and the lines under them on a touch screen.
const skipDoes = () => t('Move to the next occurrence without completing')
const detachDoes = () => t('Edit this occurrence alone and move the series on')

export function RecurrenceField({ task, onOpen }: { task: Task; onOpen?: (id: string) => void }) {
  const [draft, setDraft] = useState(task.recurrence ?? '')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    setDraft(task.recurrence ?? '')
    setError(null)
  }, [task.id, task.recurrence])

  // Occurrence records of this series: the `for N times` count and the exception
  // dates the preview leaves out (series-exceptions).
  const related = useSeriesRecords(task.id)
  const today = logicalToday()
  const budget = useMemo(() => seriesBudget(task, related, task.due?.date, today), [task, related, today])

  const phrases = useRepeatLanguages(today)
  // The rule the text means: as stored, or as quick add reads it in the user's languages.
  const read = useMemo(() => ruleFromText(draft, phrases), [draft, phrases])
  const parsed = useMemo(() => {
    const value = draft.trim() ? parseRule(read ?? draft) : null
    if (!value?.ok || value.rule.count || value.rule.until || task.recurrence || !task.deadline) return value
    const rule = { ...value.rule, until: task.deadline }
    return { ...value, rule, canonical: canonicalOf(rule) }
  }, [draft, read, task.recurrence, task.deadline])
  // Completion-relative dates depend on when the user completes the current task.
  const due = task.due?.date ?? (parsed?.ok ? firstOccurrence(parsed.rule, today) : today)
  const preview = parsed?.ok && parsed.rule.afterCompletion
    ? previewOccurrences(parsed.rule, due, today, budget.taken, 3) : null

  const example = useMemo(() => {
    const words = ruleWords('every weekday', true)
    return ruleFromText(words, phrases) === 'every weekday' ? words : 'every weekday'
  }, [phrases])

  const commit = async () => {
    setNotice(null)
    const res = await recurrenceUndoable(task.id, parsed?.ok ? parsed.canonical : read ?? draft)
    if (!res.ok) setError(res.error)
    else {
      setError(null)
      setDraft(res.rule ?? '')
    }
  }

  const recurring = !!task.recurrence && !task.completed_at
  // Habits (OpenSpec habits): only a calendar rule has a schedule to measure.
  const habitOffered = recurring && !task.deleted_at && habitRule(task) !== null
  const skip = async () => {
    setNotice((await skipOccurrence(task.id)) ? null : t('This is the last occurrence; complete or delete it instead.'))
  }
  const detach = async () => {
    const copy = await detachOccurrence(task.id)
    if (copy) onOpen?.(copy)
    else setNotice(t('This is the last occurrence; edit the task itself instead.'))
  }

  return (
    <div className="space-y-1">
      <div className="flex gap-2">
        <input
          className="ui-input"
          aria-label={t('Repeat rule')}
          list="recurrence-suggestions"
          // The example is in the user's language when the field reads it back, else in the stored English.
          placeholder={t('Does not repeat (e.g. {example})', { example })}
          value={draft}
          maxLength={200}
          aria-invalid={!!error}
          onChange={(e) => { setDraft(e.target.value); setError(null) }}
          onBlur={() => { if (draft !== (task.recurrence ?? '')) void commit() }}
          onKeyDown={(e) => {
            if (composing(e)) return
            if (e.key === 'Enter') { e.preventDefault(); void commit() }
            if (e.key === 'Escape') { setDraft(task.recurrence ?? ''); setError(null) }
          }}
        />
        {task.recurrence && (
          <Button variant="ghost" aria-label={t('Stop repeating')} onClick={() => { setDraft(''); act(recurrenceUndoable(task.id, null)) }}><Icon name="x" /></Button>
        )}
      </div>
      <datalist id="recurrence-suggestions">
        {RULE_SUGGESTIONS.map((s) => <option key={s} value={s} />)}
      </datalist>
      {!draft.trim() && !error && (
        <p className="text-meta text-faint" data-recurrence-hint>{t('Type any interval or pattern, such as {examples}.', { examples: 'every 3 months, every 2nd tuesday, every 10 days after completion' })}</p>
      )}
      {error && <ErrorText>{t('Not a rule I understand: {error}. The previous rule is kept.', { error })}</ErrorText>}
      {parsed?.ok && !parsed.rule.afterCompletion && <RepeatDates key={parsed.canonical + due}
        rule={parsed.rule} date={due} today={today} budget={budget} />}
      {preview && preview.length > 0 && (
        <p className="text-meta text-muted" data-recurrence-preview>
          {t('Next: {join}', { join: preview.map((d) => `${weekday(d).slice(0, 3)} ${formatShort(d)}`).join(' · ') })}
        </p>
      )}
      {preview?.length === 0 && <p className="text-meta text-muted">{t('No further occurrences: the next completion ends the series.')}</p>}
      {recurring && (
        <div className="flex flex-wrap gap-2 pt-1">
          <Tooltip label={skipDoes()} shortcut={keysOf('list.skip')}>
            <Button variant="ghost" size="sm" className="text-meta" onClick={() => act(skip())}>{t('⤼ Skip')}</Button>
          </Tooltip>
          <Tooltip label={detachDoes()} shortcut={keysOf('list.detach')}>
            <Button variant="ghost" size="sm" className="text-meta" onClick={() => void detach()}>{t('This occurrence only')}</Button>
          </Tooltip>
        </div>
      )}
      {/* What the two do, under them where a tap opens no tooltip (phone-control-facts). */}
      {recurring && (
        <dl className="space-y-0.5 text-meta text-faint pointer-fine:hidden" data-recurrence-actions-help>
          <div><dt className="inline text-muted">{t('⤼ Skip')}</dt>{' · '}<dd className="inline">{skipDoes()}</dd></div>
          <div><dt className="inline text-muted">{t('This occurrence only')}</dt>{' · '}<dd className="inline">{detachDoes()}</dd></div>
        </dl>
      )}
      {notice && <p className="text-meta text-muted" role="status">{notice}</p>}
      {habitOffered && <Suspense fallback={null}><HabitSection task={task} related={related} today={today} /></Suspense>}
    </div>
  )
}
