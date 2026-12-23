import { useState } from 'react'
import { t } from '../../lib/i18n'
import { Button, ErrorText, Input, Select } from '../../ui'

export function RepeatEnd({ deadline, date, until, save }: {
  deadline?: string | null; date: string; until: string; save: (value: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(until)
  const mode = editing ? 'custom' : !until ? 'forever' : until === deadline ? 'deadline' : 'custom'
  return <div className="space-y-1">
    <Select data-repeat-end aria-label={t('Ends')} className="w-full" value={mode} onChange={e => {
      const value = e.target.value
      setEditing(value === 'custom')
      if (value === 'custom') setDraft(until || deadline || '')
      else save(value === 'deadline' ? deadline! : '')
    }}>
      {deadline && <option value="deadline" disabled={deadline < date}>{t('Follow task deadline')} · {deadline}</option>}
      <option value="custom">{t('Custom end date')}</option>
      <option value="forever">{t('Repeat forever')}</option>
    </Select>
    {mode === 'custom' && <div className="flex gap-2">
      <Input aria-label={t('Custom end date')} type="date" min={date} max="9999-12-31" className="min-w-0 flex-1"
        value={draft} onChange={e => setDraft(e.target.value)} />
      <Button size="sm" disabled={!draft || draft.length !== 10 || draft < date || draft === until}
        onClick={() => save(draft)}>{t('Apply')}</Button>
    </div>}
    {((mode === 'custom' && draft && draft < date) || (mode === 'deadline' && until < date)) && <ErrorText>{t('The end is before the start')}</ErrorText>}
  </div>
}
