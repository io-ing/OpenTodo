// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { beforeEach, expect, it } from 'vitest'
import { db } from '../../lib/db'
import { createTask, resetDeviceId } from '../../lib/ops'
import { planEntries } from '../../lib/learningPlan'
import { render, waitFor } from '../../ui/test-utils'
import { PlanOccurrence } from './PlanOccurrence'

beforeEach(async () => { await db.delete(); await db.open(); resetDeviceId() })

it('fixed future occurrences offer individual actions only to an editor', async () => {
  const id = await createTask({ title: 'Training', due: { date: '2026-12-10' }, recurrence: 'every week' })
  const task = (await db.tasks.get(id))!
  const entry = planEntries(task, [], '2026-12-10', { from: '2026-12-10', to: '2026-12-24' })[1]
  const editor = await render(<PlanOccurrence entry={entry} editable onClose={() => {}} />)
  await waitFor(() => document.body.textContent!.includes('Skip this occurrence'))
  expect(document.body.textContent).toContain('Move to…')
  await editor.unmount()
  const viewer = await render(<PlanOccurrence entry={entry} editable={false} onClose={() => {}} />)
  expect(document.body.textContent).not.toContain('Skip this occurrence')
  expect(document.body.textContent).not.toContain('Move to…')
  expect(document.body.textContent).toContain('Open task')
  await viewer.unmount()
})

it('completion-relative predictions remain estimated and inspect-only', async () => {
  const id = await createTask({ title: 'Training', due: { date: '2026-12-10' }, recurrence: 'every week after completion' })
  const task = (await db.tasks.get(id))!
  const entry = planEntries(task, [], '2026-12-10', { from: '2026-12-10', to: '2026-12-24' })[1]
  const page = await render(<PlanOccurrence entry={entry} editable onClose={() => {}} />)
  await waitFor(() => document.body.textContent!.includes('Estimated'))
  expect(document.body.textContent).not.toContain('Skip this occurrence')
  expect(document.body.textContent).not.toContain('Move to…')
  await page.unmount()
})
