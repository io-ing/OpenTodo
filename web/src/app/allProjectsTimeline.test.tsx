// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { beforeEach, expect, it, vi } from 'vitest'
import { db } from '../lib/db'
import { createProject, createTask, mutate, resetDeviceId } from '../lib/ops'
import { render, waitFor } from '../ui/test-utils'
import AllProjectsTimeline from './AllProjectsTimeline'

vi.mock('./TimelineView', () => ({ TimelineView: ({ groups, editable }: { groups: { key: string; rows: { task: { id: string; project_id: string }; depth: number }[] }[]; editable: (task: { project_id: string }) => boolean }) =>
  <div data-groups>{groups.map((g) => <div key={g.key} data-group={g.key}>{g.rows.map((r) => <span key={r.task.id} data-plan-task={r.task.id} data-editable={editable(r.task)} />)}</div>)}</div>,
}))
beforeEach(async () => { await db.delete(); await db.open(); resetDeviceId() })

it('groups active projects, retains completed tasks and hides archived projects and history rows', async () => {
  const first = await createProject({ name: 'Study' })
  const second = await createProject({ name: 'Exercise' })
  await db.memberships.put({ projectId: second, role: 'viewer', ownerId: 'other', members: [] })
  const archived = await createProject({ name: 'Archive' })
  await mutate('project', archived, { archived: true })
  const done = await createTask({ title: 'Done', project_id: first })
  await mutate('task', done, { completed_at: 1 })
  const open = await createTask({ title: 'Open', project_id: second })
  const hidden = await createTask({ title: 'Hidden', project_id: archived })
  const deleted = await createTask({ title: 'Deleted', project_id: first })
  await mutate('task', deleted, { deleted_at: 3 })
  const history = await createTask({ title: 'History', project_id: first })
  await mutate('task', history, { series_id: done, completed_at: 2 })
  const r = await render(<AllProjectsTimeline />)
  await waitFor(() => r.container.querySelector(`[data-plan-task="${open}"]`) !== null)
  expect(r.container.querySelector(`[data-plan-task="${done}"]`)).not.toBeNull()
  expect(r.container.querySelector(`[data-plan-task="${hidden}"]`)).toBeNull()
  expect(r.container.querySelector(`[data-plan-task="${history}"]`)).toBeNull()
  expect(r.container.querySelector(`[data-plan-task="${deleted}"]`)).toBeNull()
  expect(r.container.querySelectorAll('[data-group]')).toHaveLength(2)
  expect(r.container.querySelector(`[data-plan-task="${open}"]`)?.getAttribute('data-editable')).toBe('false')
  await r.unmount()
})
