import { useState } from 'react'
import { t } from '../../lib/i18n'
import { applyWindow, skipReason, useWindowTasks } from '../../lib/taskWindows'
import type { TaskWindow } from '../../lib/rangePeriods'
import { Button, Dialog, DialogFooter } from '../../ui'
import { act } from '../actionError'
import { useViewerZone } from '../useViews'
import { WindowPicker } from '../datetime/WindowPicker'
import { showUndoToast } from './toastStore'

export default function WindowDialog({ ids, parentId, onClose }: { ids: readonly string[]; parentId?: string; onClose: () => void }) {
  const zone = useViewerZone()
  const [choice, choose] = useState<TaskWindow | null>(null)
  const [editing, edit] = useState(true)
  const [excluded, setExcluded] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const data = useWindowTasks(ids, parentId)
  const range = parentId ? data?.source : editing ? null : choice
  const rows = data?.tasks.map(task => ({ task, reason: range ? skipReason(task, range, data.members, zone) : null })) ?? []
  const selected = rows.filter(r => !r.reason && !excluded.includes(r.task.id)).map(r => r.task)
  async function apply() {
    if (!range || !selected.length || saving) return
    setSaving(true)
    try {
      const entry = await applyWindow(selected, range, zone, parentId)
      if (entry) showUndoToast(t('Rescheduled'), entry.id)
      onClose()
    } finally { setSaving(false) }
  }
  return (
    <Dialog title={parentId ? t('Copy date range to subtasks') : t('Date range')} onClose={onClose}>
      <div className="space-y-3" data-window-dialog>
        {!parentId && editing && <WindowPicker value={choice ?? { start: '', deadline: '' }} onPick={v => { choose(v); edit(false) }} />}
        {data && parentId && !range && <p>{t('Choose a valid date range.')}</p>}
        {range && <>
          <div className="rounded-control bg-accent-soft px-3 py-2 text-body font-medium tabular-nums text-accent" role="status">
            {range.start} → {range.deadline} · {t('{count} selected', { count: selected.length })}
          </div>
          {!parentId && <Button size="sm" variant="ghost" onClick={() => edit(true)}>{t('Edit')}</Button>}
          {!rows.length && <p>{t('No tasks found')}</p>}
          <div className="max-h-56 overflow-auto divide-y divide-soft">
            {rows.map(({ task, reason }) => (
              <label key={task.id} className="flex items-center gap-3 py-2">
                <input type="checkbox" disabled={!!reason || saving} checked={!reason && !excluded.includes(task.id)}
                  onChange={e => setExcluded(e.target.checked ? excluded.filter(id => id !== task.id) : [...excluded, task.id])} />
                <span className="min-w-0">
                  <span className="block truncate text-body">{task.title || t('Untitled')}</span>
                  <span className="block text-meta text-muted">{task.start === 'someday' ? t('Someday') : task.start || '—'} → {task.deadline || '—'}{reason && ' · ' + reason}</span>
                </span>
              </label>
            ))}
          </div>
        </>}
      </div>
      <DialogFooter>
        <Button variant="ghost" onClick={onClose}>{t('Cancel')}</Button>
        <Button variant="primary" disabled={!range || !selected.length || saving} onClick={() => act(apply())} data-apply-window>{t('Apply')}</Button>
      </DialogFooter>
    </Dialog>
  )
}
