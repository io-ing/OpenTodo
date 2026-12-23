// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { beforeEach, expect, it } from 'vitest'
import { db, useDatabase } from '../lib/db'
import { createProject, createTask, resetDeviceId, setTaskCompleted, updateTask, mutate } from '../lib/ops'
import { click, render, type, waitFor } from '../ui/test-utils'
import { ViewsView } from './ViewsView'
import { FilterView } from './FilterView'
import { parseRoute } from './router'

let n = 0
beforeEach(() => {
  useDatabase(`undated-view-${Date.now()}-${n++}`)
  resetDeviceId()
  localStorage.clear()
  history.replaceState(null, '', '/views')
})

it('opens the three-condition view, excludes every dated state, updates locally and saves the complete query', async () => {
  const undated = await createTask({ title: 'Entirely undated' })
  await createTask({ title: 'Date only', due: { date: '2026-12-11' } })
  await createTask({ title: 'Time set', due: { date: '2026-12-11', time: '10:00' } })
  await createTask({ title: 'Start only', start: '2026-12-12' })
  await createTask({ title: 'Deadline only', deadline: '2026-12-13' })
  await createTask({ title: 'Parked', start: 'someday' })
  await setTaskCompleted(await createTask({ title: 'Finished' }), true)
  const archived = await createProject({ name: 'Archived' })
  await createTask({ title: 'Archived task', project_id: archived })
  await mutate('project', archived, { archived: true })
  const overview = await render(<ViewsView />)
  await click(overview.container.querySelector('[data-undated-view] button')!)
  const route = parseRoute(location.pathname + location.search)
  expect(route).toEqual({ view: 'filter', q: 'no date & no start & no deadline' })
  expect(await db.views.count()).toBe(0)
  await overview.unmount()
  if (route.view !== 'filter') throw new Error('Expected filter route')
  const r = await render(<FilterView initialQuery={route.q} />)
  const ids = () => [...r.container.querySelectorAll('[data-task-id]')].map((e) => e.getAttribute('data-task-id'))
  await waitFor(() => ids().includes(undated), 'undated result')
  expect(ids()).toEqual([undated])
  await updateTask(undated, { deadline: '2026-12-20' })
  await waitFor(() => ids().length === 0, 'date assigned locally')
  await updateTask(undated, { deadline: null })
  await waitFor(() => ids().includes(undated), 'date cleared locally')
  await click([...r.container.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Save as view')!)
  await type(r.container.querySelector<HTMLInputElement>('input[aria-label="View name"]')!, 'No scheduling dates')
  await click([...r.container.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Save view')!)
  await waitFor(async () => (await db.views.count()) === 1, 'view saved')
  expect((await db.views.toArray())[0].query).toBe('no date & no start & no deadline')
  await r.unmount()
})
