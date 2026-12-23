// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { expect, it } from 'vitest'
import { db } from '../../lib/db'
import { createTask } from '../../lib/ops'
import { undoBatch } from '../../lib/undo'
import { click, key, render, type, waitFor } from '../../ui/test-utils'
import WindowDialog from '../bulk/WindowDialog'
import { periods, validDay } from '../../lib/rangePeriods'
import { skipReason } from '../../lib/taskWindows'
import { ProjectSchedule } from './ProjectSchedule'
import { setupTaskDetailTests } from './taskDetail.testkit'

setupTaskDetailTests()

async function setup() {
  const due = { date: '2026-10-20', time: '15:00' }
  const id = await createTask({ title: 'Review', due })
  const task = (await db.tasks.get(id))!
  const r = await render(<ProjectSchedule task={task} />)
  await waitFor(() => !!r.container.querySelector('[data-range-calendar]'))
  const pick = (date: string) => click(r.container.querySelector(`[data-range-calendar] [data-date="${date}"]`)!)
  return { ...r, pick, id, due }
}

it('writes the window together, preserves execution time and undoes both fields', async () => {
  const { id, due, pick, unmount, container } = await setup()
  await pick('2026-10-16')
  expect((await db.tasks.get(id))?.start ?? null).toBeNull()
  await pick('2026-10-24')
  // The rendered task still has its old dates until its parent refreshes.
  const selected = container.querySelectorAll('[aria-selected="true"] [data-date]')
  expect([...selected].map(el => el.getAttribute('data-date'))).toEqual(['2026-10-16', '2026-10-24'])
  await waitFor(async () => (await db.tasks.get(id))?.deadline === '2026-10-24')
  expect(await db.tasks.get(id)).toMatchObject({ start: '2026-10-16', due })
  await waitFor(async () => (await db.assistantUndo.count()) > 0, 'undo history saved')
  const steps = await db.assistantUndo.toArray()
  expect(steps).toHaveLength(1)
  await undoBatch(steps[0].id)
  const restored = (await db.tasks.get(id))!
  expect([restored.start ?? null, restored.deadline ?? null, restored.due]).toEqual([null, null, due])
  await unmount()
})

it('rejects a late start and reversed window, and discards an incomplete selection', async () => {
  const { container, id, pick, unmount } = await setup()
  await pick('2026-10-22')
  expect(container.textContent).toContain('on or before')
  await pick('2026-10-15')
  await pick('2026-10-14')
  expect(container.textContent).toContain('before the start')
  await unmount()
  expect((await db.tasks.get(id))?.start ?? null).toBeNull()
  expect(await db.assistantUndo.count()).toBe(0)
})

const year = { start: '2027-01-01', deadline: '2027-12-31' }

it('handles leap days and calendar boundaries', () => {
  expect(validDay('2027-02-29')).toBe(false)
  expect(periods('2028-01-31')[3].deadline).toBe('2028-02-29')
  expect(periods('2026-12-15')[5]).toMatchObject({ start: year.start, deadline: '2027-03-31' })
  expect(periods('2026-12-15')[7]).toMatchObject(year)
})

it('jumps to months and accepts typed endpoints', async () => {
  const { container, unmount, id } = await setup()
  await click(container.querySelector('[data-jump-month]')!)
  await waitFor(() => !!container.querySelector('[data-month-jump]'))
  await click(container.querySelector('[data-month-jump] .grid button')!)
  expect(container.querySelector('[data-date="2026-01-05"]')).toBeTruthy()
  const [start, end] = container.querySelectorAll<HTMLInputElement>('[data-range-input]')
  await type(start, '2026-01-01')
  await type(end, year.deadline)
  await key(end, 'Enter')
  await waitFor(async () => (await db.tasks.get(id))?.deadline === year.deadline)
  expect((await db.tasks.get(id))?.start).toBe('2026-01-01')
  await unmount()
})

it('copies only direct eligible rows after preview and undoes the batch', async () => {
  const parent = await createTask({ title: 'Parent', ...year })
  const child = (title: string) => createTask({ title, parent_id: parent })
  const a = await child('One')
  const b = await child('Two')
  const c = await createTask({ title: 'Busy', parent_id: parent, due: { date: '2026-12-20' } })
  const d = await createTask({ title: 'Deeper', parent_id: a })
  const task = (await db.tasks.get(a))!
  expect(skipReason({ ...task, project_id: 'p' }, year, new Map([['p', { projectId: 'p', role: 'viewer', ownerId: 'o', members: [] }]]), 'UTC')).toBe('Read-only')
  const { unmount } = await render(<WindowDialog ids={[]} parentId={parent} onClose={() => {}} />)
  await waitFor(() => document.querySelectorAll('[data-window-dialog] label').length === 3)
  expect(document.querySelectorAll('[data-window-dialog] input:disabled')).toHaveLength(1)
  expect((await db.tasks.get(a))?.start).toBeFalsy()
  await click(document.querySelector('[data-apply-window]')!)
  await waitFor(async () => (await db.assistantUndo.count()) === 1)
  for (const id of [a, b]) expect(await db.tasks.get(id)).toMatchObject(year)
  for (const id of [c, d]) expect((await db.tasks.get(id))?.start).toBeFalsy()
  await undoBatch((await db.assistantUndo.toArray())[0].id)
  for (const id of [a, b]) expect((await db.tasks.get(id))?.start).toBeFalsy()
  await unmount()
})

it('previews next year and leaves unchecked tasks alone', async () => {
  const ids = [await createTask({ title: 'A' }), await createTask({ title: 'B' })]
  const { unmount } = await render(<WindowDialog ids={ids} onClose={() => {}} />)
  await click(document.querySelector('[data-periods] button:last-child')!)
  await waitFor(() => document.querySelectorAll('[data-window-dialog] label').length === 2)
  await click(document.querySelector('[data-window-dialog] input')!)
  await click(document.querySelector('[data-apply-window]')!)
  await waitFor(async () => (await db.tasks.get(ids[1]))?.deadline === year.deadline)
  expect((await db.tasks.get(ids[0]))?.start).toBeFalsy()
  await unmount()
})

it('keeps the field buttons mounted when setting only a deadline', async () => {
  const { id, due, container, unmount } = await setup()
  const deadline = container.querySelector<HTMLButtonElement>('[data-schedule-field="deadline"]')!
  const body = () => container.querySelector<HTMLElement>('[data-schedule-body]')!
  const range = body()
  range.scrollTop = 120
  await click(deadline)
  expect(body()).not.toBe(range)
  expect(body().scrollTop).toBe(0)
  expect(body().contains(deadline)).toBe(false)
  const editor = body()
  await click(editor.querySelector('[data-date="2026-10-24"]')!)
  await waitFor(async () => (await db.tasks.get(id))?.deadline === '2026-10-24')
  expect(container.querySelector('[data-schedule-field="deadline"]')).toBe(deadline)
  expect(body()).toBe(editor)
  const task = await db.tasks.get(id)
  expect(task?.start ?? null).toBeNull()
  expect(task?.due).toEqual(due)
  await unmount()
})
