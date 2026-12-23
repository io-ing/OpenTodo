import { useState } from 'react'
import { Button, Dialog, DialogFooter, Field, Input } from '../ui'
import { t } from '../lib/i18n'
import type { PlanRange } from '../lib/learningPlan'

export function PlanRangeDialog({ range, onApply, onClose }: { range: PlanRange; onApply: (range: PlanRange) => void; onClose: () => void }) {
  const [draft, setDraft] = useState(range)
  const valid = !!draft.from && !!draft.to && draft.from <= draft.to
  return <Dialog title={t('Date range')} onClose={onClose}>
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (valid) { onApply(draft); onClose() } }}>
      <Field label={t('From')}><Input type="date" required value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} /></Field>
      <Field label={t('To')}><Input type="date" required min={draft.from} value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} /></Field>
      <DialogFooter><Button variant="ghost" onClick={onClose}>{t('Cancel')}</Button><Button variant="primary" type="submit" disabled={!valid}>{t('Apply')}</Button></DialogFooter>
    </form>
  </Dialog>
}
