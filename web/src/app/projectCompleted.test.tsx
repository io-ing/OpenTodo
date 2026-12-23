// @vitest-environment happy-dom
// Completed tasks kept in a project's list (OpenSpec project-completed-section,
// issue #145): off by default, a closed Completed group at the end when on,
// completing moves a task into it and reopening brings it back.
import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../lib/db'
import { createProject, createSubtask, createTask, mutate, resetDeviceId, setTaskCompleted } from '../lib/ops'
import { createSection, loadShowCompleted, saveShowCompleted, saveViewMode } from '../lib/sections'
import { click, render, mockFetch, noPublicLinks, waitFor } from '../ui/test-utils'
import { TaskListView } from './TaskListView'

// The project header asks the server for its public links.
beforeEach(() => mockFetch(noPublicLinks))
afterEach(() => { vi.unstubAllGlobals() })
beforeEach(async () => {
  await db.delete()
  await db.open()
  resetDeviceId()
})


const group = (c: HTMLElement) => c.querySelector<HTMLElement>('[data-completed-group]')
const titlesIn = (el: Element | null) => [...(el?.querySelectorAll('[data-task-id]') ?? [])].map((e) => e.textContent?.match(/Milk|Eggs|Bread|Apples/)?.[0])

async function groceries() {
  const pid = await createProject({ name: 'Groceries' })
  const milk = await createTask({ title: 'Milk', project_id: pid })
  const eggs = await createTask({ title: 'Eggs', project_id: pid })
  const bread = await createTask({ title: 'Bread', project_id: pid })
  await createTask({ title: 'Apples', project_id: pid })
  await setTaskCompleted(milk, true)
  // Eggs is completed after Milk: a later millisecond.
  const at = Date.now()
  await waitFor(() => Date.now() > at, 'the next millisecond')
  await setTaskCompleted(eggs, true)
  return { pid, milk, eggs, bread }
}

describe('Completed group in a project', () => {
  it.each(['list', 'board'] as const)('keeps outstanding renewals but hides history in the %s', async (mode) => {
    const pid = await createProject({ name: 'Services' })
    await saveViewMode(pid, mode)
    const series = await createTask({ title: 'Renewal', project_id: pid, due: { date: '2027-05-25' }, recurrence: 'every year' })
    const record = await createTask({ title: 'Earlier renewal', project_id: pid, due: { date: '2026-11-25' } })
    await mutate('task', record, { series_id: series, occurrence_date: '2026-11-25' })
    const ordinary = await createTask({ title: 'Receipt', project_id: pid })
    await setTaskCompleted(ordinary, true)
    const r = await render(<TaskListView route={{ view: 'project', id: pid }} />)
    const visible = (id: string) => !!r.container.querySelector(`[data-task-id="${id}"]`)
    await waitFor(() => visible(series) && visible(record), 'open renewal and series')
    await saveShowCompleted(pid, true)
    if (mode === 'board') {
      await waitFor(() => !!r.container.querySelector('[data-column-strip]'))
      await click(r.container.querySelector('[data-column-strip]')!)
    }
    await waitFor(() => visible(ordinary), 'ordinary completed task')
    expect(visible(record)).toBe(true)
    await setTaskCompleted(record, true)
    await waitFor(() => !visible(record), 'history leaves the project rows')
    expect(visible(series)).toBe(true)
    await setTaskCompleted(record, false)
    await waitFor(() => visible(record), 'reopened renewal returns')
    await mutate('task', record, { skipped: true, completed_at: Date.now() })
    await waitFor(() => !visible(record), 'skipped renewal leaves')
    await r.unmount()
  })

  it('is off by default: completed tasks stay out of the list', async () => {
    const { pid } = await groceries()
    expect(await loadShowCompleted(pid)).toBe(false)
    const r = await render(<TaskListView route={{ view: 'project', id: pid }} />)
    await waitFor(() => r.container.textContent!.includes('Apples'))
    expect(group(r.container)).toBeNull()
    expect(r.container.textContent).not.toContain('Milk')
    await r.unmount()
  })

  it('shows completed ordinary tasks in their original tree and sibling order', async () => {
    const { pid, milk, eggs, bread } = await groceries()
    const child = await createSubtask(bread, 'Milk child')
    await setTaskCompleted(child, true)
    await saveShowCompleted(pid, true)
    const r = await render(<TaskListView route={{ view: 'project', id: pid }} />)
    await waitFor(() => r.container.querySelector(`[data-task-id="${child}"]`) !== null)
    expect(group(r.container)).toBeNull()
    const rows = [...r.container.querySelectorAll('[data-task-id]')]
    expect(rows.map((row) => row.getAttribute('data-task-id')).filter((id) => id === milk || id === eggs)).toEqual([milk, eggs])
    expect(rows.find((row) => row.getAttribute('data-task-id') === child)?.getAttribute('aria-level')).toBe('2')
    await r.unmount()
  })

  it('completing and reopening keep the same row and position', async () => {
    const { pid, bread, milk } = await groceries()
    await saveShowCompleted(pid, true)
    const r = await render(<TaskListView route={{ view: 'project', id: pid }} />)
    await waitFor(() => r.container.querySelector(`[data-task-id="${milk}"]`) !== null)
    const before = titlesIn(r.container)
    await setTaskCompleted(bread, true)
    await waitFor(() => r.container.querySelector(`[data-task-id="${bread}"] button[aria-label="Reopen Bread"]`) !== null)
    expect(titlesIn(r.container)).toEqual(before)
    await setTaskCompleted(milk, false)
    await waitFor(() => r.container.querySelector(`[data-task-id="${milk}"] button[aria-label="Complete Milk"]`) !== null)
    expect(titlesIn(r.container)).toEqual(before)
    await r.unmount()
  })

  it('replaces the per-section "n completed" of a section whose tasks are all done', async () => {
    const pid = await createProject({ name: 'Groceries' })
    const done = await createSection(pid, 'Done')
    const id = await createTask({ title: 'Milk', project_id: pid, section_id: done })
    await setTaskCompleted(id, true)
    const r = await render(<TaskListView route={{ view: 'project', id: pid }} />)
    await waitFor(() => r.container.querySelector('[data-reveal-completed]') !== null)
    await saveShowCompleted(pid, true)
    await waitFor(() => r.container.textContent!.includes('Milk'))
    expect(r.container.querySelector('[data-reveal-completed]')).toBeNull()
    await r.unmount()
  })

  it('is switched from the project menu in the List and Board layouts, not in the timeline', async () => {
    const { pid } = await groceries()
    const r = await render(<TaskListView route={{ view: 'project', id: pid }} />)
    await waitFor(() => r.container.querySelector('button[aria-label="Project menu"]') !== null)
    const item = () => document.querySelector<HTMLElement>('[data-menu-label="Show completed tasks"]')
    await click(r.container.querySelector('button[aria-label="Project menu"]')!)
    await waitFor(() => item() !== null)
    expect(item()!.getAttribute('aria-checked')).toBe('false')
    await click(item()!)
    await waitFor(() => r.container.textContent!.includes('Milk'))
    expect(await loadShowCompleted(pid)).toBe(true)
    // The board shares the preference (board-completed-column D1): its menu offers it, checked, and the board ends with the Completed column.
    await saveViewMode(pid, 'board')
    await waitFor(() => group(r.container) === null && r.container.querySelector('[data-column-completed]') !== null, 'the Completed column')
    await click(r.container.querySelector('button[aria-label="Project menu"]')!)
    await waitFor(() => item() !== null)
    expect(item()!.getAttribute('aria-checked')).toBe('true')
    await click(item()!)
    await waitFor(() => r.container.querySelector('[data-column-completed]') === null, 'the column leaves')
    await saveViewMode(pid, 'timeline')
    await waitFor(() => r.container.querySelector('[data-board]') === null, 'the timeline')
    await click(r.container.querySelector('button[aria-label="Project menu"]')!)
    await waitFor(() => document.querySelectorAll('[role^="menuitem"]').length > 0, 'the project menu')
    expect(item()).toBeNull()
    await r.unmount()
  })
})

it('sets project depth across sections and remembers the chosen branches', async () => {
  const pid = await createProject({ name: 'Study' })
  const a = await createSection(pid, 'A')
  const b = await createSection(pid, 'B')
  const root = await createTask({ title: 'One', project_id: pid, section_id: a })
  const child = await createSubtask(root, 'Two')
  const leaf = await createSubtask(child, 'Three')
  const other = await createTask({ title: 'Other', project_id: pid, section_id: b })
  const second = await createSubtask(other, 'Second')
  const open = () => render(<TaskListView route={{ view: 'project', id: pid }} />)
  let r = await open()
  const has = (id: string) => !!r.container.querySelector(`[data-task-id="${id}"]`)
  const choose = async (label: string) => {
    await click(r.container.querySelector('[data-project-layouts] [aria-label="Expand to level"]')!)
    await click(document.querySelector(`[data-menu-label="${label}"]`)!)
  }
  await waitFor(() => has(leaf) && has(second))
  const toggle = (action: string) => click(r.container.querySelector(`[data-project-layouts] [aria-label="${action}"]`)!)
  await toggle('Collapse all')
  await waitFor(() => !has(root) && !has(other))
  await toggle('Expand all')
  await waitFor(() => has(leaf) && has(second))
  await choose('Sections only')
  await waitFor(() => !has(root) && !has(other))
  await choose('Level 1')
  await waitFor(() => has(root) && has(other) && !has(child) && !has(second))
  await choose('Level 2')
  await waitFor(() => has(child) && has(second) && !has(leaf))
  await r.unmount()
  r = await open()
  await waitFor(() => has(child) && has(second) && !has(leaf))
  await toggle('Expand all')
  await waitFor(() => has(leaf))
  await r.unmount()
})

it('keeps roots visible when collapsing a project without sections', async () => {
  const pid = await createProject({ name: 'Reading' })
  const root = await createTask({ title: 'Book', project_id: pid })
  const child = await createSubtask(root, 'Chapter')
  const r = await render(<TaskListView route={{ view: 'project', id: pid }} />)
  const has = (id: string) => !!r.container.querySelector(`[data-task-id="${id}"]`)
  await waitFor(() => has(child))
  await click(r.container.querySelector('[data-project-layouts] [aria-label="Collapse all"]')!)
  await waitFor(() => has(root) && !has(child))
  await click(r.container.querySelector('[data-project-layouts] [aria-label="Expand all"]')!)
  await waitFor(() => has(child))
  await r.unmount()
})
