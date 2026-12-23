// @vitest-environment happy-dom
// The When control (OpenSpec changes ux-overhaul and task-panel-polish): one editor
// with six segments, each now quick choices, the date in words and a calendar. Each
// writes exactly the field its previous editor wrote (checked on the queued ops),
// locally first and offline.
import 'fake-indexeddb/auto'
import { useLiveQuery } from 'dexie-react-hooks'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../lib/db'
import { dayPartOf } from '../../lib/dayParts'
import { undoBatch } from '../../lib/undo'
import { createTask, mutate } from '../../lib/ops'
import { applyLanguagePreference } from '../../lib/i18n'
import { ruleWords } from '../../lib/recurrenceWords'
import { USER_PREFS_ID } from '../../lib/userPrefs'
import { click, flush, key, render, type, waitFor } from '../../ui/test-utils'
import { setupTaskDetailTests } from './taskDetail.testkit'
import { WhenControl } from './WhenControl'
import * as undoable from '../undoable'

setupTaskDetailTests()

async function mount(id: string, focus: Parameters<typeof WhenControl>[0]['focus'] = 'due') {
  const task = (await db.tasks.get(id))!
  const onDone = vi.fn()
  const r = await render(<Live id={id} focus={focus} onDone={onDone} />)
  await waitFor(() => !!r.container.querySelector('[data-when-segment]') && r.container.contains(document.activeElement), 'the control with its focused segment')
  const seg = (name: string) => r.container.querySelector(`[data-when-segment="${name}"]`) as HTMLElement
  return { ...r, task, onDone, seg }
}

/** The control over the live task, as the chip renders it. */
function Live({ id, focus, onDone }: { id: string; focus: Parameters<typeof WhenControl>[0]['focus']; onDone: () => void }) {
  const task = useLiveQuery(() => db.tasks.get(id), [id])
  return task ? <WhenControl task={task} focus={focus} onDone={onDone} /> : null
}

/** Where the outbox stands now (the clock is frozen, so ops are counted, not timed). */
const mark = () => db.outbox.count()
/** Field names and values of the task ops queued after `from`. */
async function queuedFields(id: string, from: number): Promise<Record<string, unknown>> {
  const ops = (await db.outbox.toArray()).slice(from).filter((o) => o.entityId === id)
  return Object.fromEntries(ops.map((o) => [o.field, o.value]))
}
/** Wait until a task op is queued after `from`. */
const queued = (id: string, from: number) => waitFor(async () => Object.keys(await queuedFields(id, from)).length > 0, 'the write queued')

describe('WhenControl', () => {
  it('shows five segments under one header, focuses the asked one, and Done calls back', async () => {
    const id = await createTask({ title: 'Plan' })
    const { container, seg, onDone, unmount } = await mount(id, 'deadline')
    expect([...container.querySelectorAll('[data-when-segment]')].map((s) => s.getAttribute('data-when-segment'))).toEqual(['due', 'start', 'deadline', 'repeat', 'reminders'])
    expect(seg('deadline').contains(document.activeElement)).toBe(true)
    await click(container.querySelector<HTMLButtonElement>('[data-when-close]')!)
    expect(onDone).toHaveBeenCalled()
    await unmount()
  })

  it('Do on writes the due field only, as the due editor did', async () => {
    const id = await createTask({ title: 'Plan' })
    const { seg, unmount } = await mount(id)
    const from = await mark()
    const date = seg('due').querySelector('input') as HTMLInputElement
    await type(date, '2026-11-03')
    await key(date, 'Enter')
    await queued(id, from)
    expect(await queuedFields(id, from)).toEqual({ due: { date: '2026-11-03' } })
    await unmount()
  })

  it('Start writes start (a date, Someday parks with due cleared, a quick choice starts it again)', async () => {
    const id = await createTask({ title: 'Plan', due: { date: '2026-10-20' } })
    const { seg, unmount } = await mount(id, 'start')
    let from = await mark()
    const date = seg('start').querySelector('input') as HTMLInputElement
    expect(document.activeElement).toBe(date)
    await type(date, '2026-10-16')
    await key(date, 'Enter')
    await queued(id, from)
    expect(await queuedFields(id, from)).toEqual({ start: '2026-10-16' })
    // One step of undo history, no toast (undo-start-zone): undo takes the start away again.
    await waitFor(async () => (await db.assistantUndo.count()) === 1, 'one step')
    const steps = await db.assistantUndo.toArray()
    expect(steps.map((s) => s.label)).toEqual(['Rescheduled'])
    await undoBatch(steps[0].id)
    expect((await db.tasks.get(id))!.start ?? null).toBeNull()

    from = await mark()
    await click([...seg('start').querySelectorAll('button')].find((b) => b.textContent?.includes('Someday'))!)
    await queued(id, from)
    expect(await queuedFields(id, from)).toMatchObject({ start: 'someday', due: null })

    from = await mark()
    await click(seg('start').querySelector('[data-choice="tomorrow"]')!)
    await queued(id, from)
    expect(await queuedFields(id, from)).toMatchObject({ start: '2026-10-15' })
    await unmount()
  })

  it('Deadline writes deadline only, typed or from a quick choice', async () => {
    const id = await createTask({ title: 'Plan', due: { date: '2026-10-15' } })
    const { seg, unmount } = await mount(id, 'deadline')
    let from = await mark()
    const input = seg('deadline').querySelector('input') as HTMLInputElement
    await type(input, 'fri')
    await key(input, 'Enter')
    await queued(id, from)
    expect(await queuedFields(id, from)).toEqual({ deadline: '2026-10-16' })
    from = await mark()
    await click(seg('deadline').querySelector('[data-choice="end-of-month"]')!)
    await queued(id, from)
    expect(await queuedFields(id, from)).toEqual({ deadline: '2026-10-31' })
    await unmount()
  })


  it('Repeat writes recurrence only, from a preset or the custom rule', async () => {
    const id = await createTask({ title: 'Plan', due: { date: '2026-10-15' } })
    const { seg, unmount } = await mount(id, 'repeat')
    let from = await mark()
    // Presets name the due date's weekday and day; the rule written is the editor's own.
    await click(seg('repeat').querySelector('[data-preset="weekly"]')!)
    await queued(id, from)
    await waitFor(() => seg('repeat').querySelector('[data-preset="weekly"]')!.getAttribute('aria-checked') === 'true', 'the preset checked')
    expect(Object.keys(await queuedFields(id, from))).toEqual(['recurrence'])
    expect((await db.tasks.get(id))!.recurrence).toBe('every thursday')
    expect(seg('repeat').querySelector('[data-preset="weekly"]')!.getAttribute('aria-checked')).toBe('true')
    expect(seg('repeat').querySelector('[data-rule-words]')!.textContent).toBe('Every week on Thursday')
    from = await mark()
    await click(seg('repeat').querySelector('[data-preset="custom"]')!)
    await waitFor(() => !!seg('repeat').querySelector('input[aria-label="Repeat rule"]'), 'the rule field')
    const input = seg('repeat').querySelector('input[aria-label="Repeat rule"]') as HTMLInputElement
    await type(input, 'every week')
    await key(input, 'Enter')
    await queued(id, from)
    const fields = await queuedFields(id, from)
    expect(Object.keys(fields)).toEqual(['recurrence'])
    expect((await db.tasks.get(id))!.recurrence).toBeTruthy()
    await unmount()
  })

  it('the rule field reads the interface language as quick add does, and stores the English rule (repeat-field-language)', async () => {
    await applyLanguagePreference('nl', ['nl'])
    try {
      // 2026-10-14 is a Wednesday, so "elke vrijdag" is not the due date's weekday.
      const id = await createTask({ title: 'Filter vervangen', due: { date: '2026-10-14' } })
      const { seg, unmount } = await mount(id, 'repeat')
      await click(seg('repeat').querySelector('[data-preset="custom"]')!)
      await waitFor(() => !!seg('repeat').querySelector('input[aria-label]'), 'the rule field')
      const input = seg('repeat').querySelector('input[list="recurrence-suggestions"]') as HTMLInputElement
      expect(input.placeholder).toContain('elke werkdag')
      let from = await mark()
      await type(input, 'elke vrijdag')
      await waitFor(() => !!seg('repeat').querySelector('[data-recurrence-preview]'), 'the preview of a Dutch rule')
      await key(input, 'Enter')
      await queued(id, from)
      expect(await queuedFields(id, from)).toEqual({ recurrence: 'every friday' })
      await waitFor(() => input.value === 'every friday', 'the field shows the stored rule')
      await waitFor(() => seg('repeat').querySelector('[data-rule-words]')?.textContent === 'Elke week op vrijdag', 'the rule in Dutch above')
      from = await mark()
      await type(input, 'elke 3 dagen na voltooiing')
      await key(input, 'Enter')
      await queued(id, from)
      expect(await queuedFields(id, from)).toEqual({ recurrence: 'every 3 days after completion' })
      // The field resets its text and clears its error when the live task's rule changes. Wait for the
      // live task to arrive (the words above render from it in the same pass) before typing, or a late
      // reset wipes the typed words or the refusal below.
      await waitFor(() => seg('repeat').querySelector('[data-rule-words]')?.textContent === ruleWords('every 3 days after completion'), 'the live task shows the second rule')
      // Words that are no rule in any active language keep the previous rule.
      await type(input, 'elke blursdag')
      await key(input, 'Enter')
      await waitFor(() => !!seg('repeat').querySelector('[role="alert"]'), 'the refusal')
      expect((await db.tasks.get(id))!.recurrence).toBe('every 3 days after completion')
      await unmount()
    } finally {
      await applyLanguagePreference('en', ['en-US'])
    }
  })

  it('a custom every 2 weeks on <the due date’s weekday> is written as every 2 weeks, which 1.0 reads (recurrence-1-0-compatible)', async () => {
    // 2026-10-17 is a Saturday, 2026-10-14 a Wednesday.
    for (const [date, want] of [['2026-10-17', 'every 2 weeks'], ['2026-10-14', 'every 2 weeks on saturday']] as const) {
      const id = await createTask({ title: 'Bins', due: { date } })
      const { seg, unmount } = await mount(id, 'repeat')
      await click(seg('repeat').querySelector('[data-preset="custom"]')!)
      await waitFor(() => !!seg('repeat').querySelector('input[aria-label="Repeat rule"]'), 'the rule field')
      const input = seg('repeat').querySelector('input[aria-label="Repeat rule"]') as HTMLInputElement
      const from = await mark()
      await type(input, 'every 2 weeks on sat')
      await key(input, 'Enter')
      await queued(id, from)
      expect(await queuedFields(id, from)).toEqual({ recurrence: want })
      await waitFor(() => input.value === want, 'the field shows the stored rule')
      await unmount()
    }
  })

  it('Reminders adds a reminder record and touches no task field', async () => {
    const id = await createTask({ title: 'Plan', due: { date: '2026-10-15', time: '09:00' } })
    const { seg, unmount } = await mount(id, 'reminders')
    const from = await mark()
    const add = seg('reminders').querySelector('button[aria-label="Add reminder"]') as HTMLButtonElement
    expect(document.activeElement).toBe(add)
    await click(add)
    await waitFor(() => [...document.querySelectorAll('[role="menuitem"]')].some((i) => i.textContent?.includes('At due time')), 'the reminder menu')
    await click([...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find((i) => i.textContent?.includes('At due time'))!)
    await waitFor(async () => (await db.reminders.where('task_id').equals(id).count()) === 1, 'the reminder stored')
    expect(await queuedFields(id, from)).toEqual({})
    const reminders = (await db.outbox.toArray()).slice(from).filter((o) => o.entity === 'reminder')
    expect(reminders.length).toBeGreaterThan(0)
    expect(await db.reminders.where('task_id').equals(id).count()).toBe(1)
    await unmount()
  })

  it('offline: start and deadline land locally and queue for sync while the network is down', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
    const id = await createTask({ title: 'Plan', due: { date: '2026-10-20' } })
    const { seg, unmount } = await mount(id, 'start')
    const from = await mark()
    const start = seg('start').querySelector('input') as HTMLInputElement
    await type(start, '2026-10-16')
    await key(start, 'Enter')
    await waitFor(async () => (await db.tasks.get(id))!.start === '2026-10-16', 'the start date written')
    const deadline = seg('deadline').querySelector('input') as HTMLInputElement
    await type(deadline, '2026-10-22')
    await key(deadline, 'Enter')
    await waitFor(async () => (await db.tasks.get(id))!.deadline === '2026-10-22', 'the deadline written')
    expect(await db.tasks.get(id)).toMatchObject({ start: '2026-10-16', deadline: '2026-10-22' })
    expect(await queuedFields(id, from)).toEqual({ start: '2026-10-16', deadline: '2026-10-22' })
    vi.unstubAllGlobals()
    await unmount()
  })

  // OpenSpec change when-picker: web-app "Do on segment", day-parts "Setting the part of the day".
  describe('Do on: the time of day row', () => {
    const row = (seg: (n: string) => HTMLElement) => seg('due').querySelector<HTMLElement>('[data-time-of-day]')!
    const option = (seg: (n: string) => HTMLElement, id: string) => row(seg).querySelector<HTMLButtonElement>(`[data-segment="${id}"]`)!
    const checked = (seg: (n: string) => HTMLElement) => row(seg).querySelector('[aria-checked="true"]')?.getAttribute('data-segment')
    const timeLine = (seg: (n: string) => HTMLElement) => seg('due').querySelector<HTMLElement>('[data-due-time]')
    /** The task ops queued after `from` were one batch (one timestamp). */
    const oneBatch = async (id: string, from: number) => new Set((await db.outbox.toArray()).slice(from).filter((o) => o.entityId === id).map((o) => o.ts)).size === 1
    // The step is stored after the write lands, so wait for this task's due step rather than reading the newest entry.
    const undoLast = async (id: string) => {
      const step = async () => (await db.assistantUndo.toArray()).find((u) => u.inverse.some((c) => c.entityId === id && !c.created && 'due' in c.patch))
      await waitFor(async () => !!(await step()), 'the undo step')
      await undoBatch((await step())!.id)
    }
    const partsOn = () => mutate('user_prefs', USER_PREFS_ID, { day_parts: 'on' })
    afterEach(() => mutate('user_prefs', USER_PREFS_ID, { day_parts: '' }))

    it('the placeholder teaches the field; Tomorrow in one click; no zone and no time-zone hint without a time', async () => {
      const id = await createTask({ title: 'Plan' })
      const { seg, unmount } = await mount(id)
      expect(seg('due').querySelector<HTMLInputElement>('[data-date-words]')!.placeholder).toBe('tomorrow 3pm, next fri')
      expect(seg('due').querySelector('[data-choice="none"]')).toBeNull()
      const from = await mark()
      await click(seg('due').querySelector('[data-choice="tomorrow"]')!)
      await queued(id, from)
      expect(await queuedFields(id, from)).toEqual({ due: { date: '2026-10-15' } })
      await waitFor(() => !option(seg, 'none').disabled, 'the row enabled')
      expect(seg('due').querySelector('[data-zone-inline]')).toBeNull()
      expect(seg('due').textContent).not.toMatch(/time zone|Floating/i)
      expect(seg('due').querySelector('button[aria-label="Clear due date"]')).toBeNull()
      await unmount()
    })

    it('without a date the row is shown disabled, named so; a day picked in the calendar enables it in place', async () => {
      const id = await createTask({ title: 'Plan' })
      const { seg, unmount } = await mount(id)
      expect(row(seg).getAttribute('aria-label')).toBe('Time of day (choose a date first)')
      expect([...row(seg).querySelectorAll('button')].every((b) => b.disabled)).toBe(true)
      const place = () => [...row(seg).parentElement!.parentElement!.children].indexOf(row(seg).parentElement!)
      const before = place()
      await click(seg('due').querySelector('[data-date="2026-10-20"]')!)
      await waitFor(() => !option(seg, 'evening').disabled, 'the row enabled')
      expect(row(seg).getAttribute('aria-label')).toBe('Time of day')
      expect(place()).toBe(before)
      await unmount()
    })

    it('day parts off: Any time, Evening and Time; Evening on a later day writes the flag and never reads "This Evening"', async () => {
      const id = await createTask({ title: 'Plan', due: { date: '2026-10-20' } })
      const { seg, unmount } = await mount(id)
      expect([...row(seg).querySelectorAll('[role="radio"]')].map((b) => b.textContent)).toEqual(['Any time', 'Evening', 'Time'])
      expect(row(seg).getAttribute('role')).toBe('radiogroup')
      expect(checked(seg)).toBe('none')
      expect(seg('due').querySelector('[role="switch"]')).toBeNull()
      const from = await mark()
      await click(option(seg, 'evening'))
      await queued(id, from)
      expect(await queuedFields(id, from)).toEqual({ evening: true, day_part: null })
      await waitFor(() => checked(seg) === 'evening', 'Evening selected')
      expect(seg('due').textContent).not.toContain('This Evening')
      await unmount()
    })

    it('day parts on: Morning in the row of a task due at 14:00 clears the time in one batch, and one Undo restores both', async () => {
      await partsOn()
      const id = await createTask({ title: 'Plan', due: { date: '2026-10-14', time: '14:00' } })
      const { seg, unmount } = await mount(id)
      await waitFor(() => row(seg).querySelectorAll('[role="radio"]').length === 5, 'five choices')
      expect([...row(seg).querySelectorAll('[role="radio"]')].map((b) => b.textContent)).toEqual(['Any time', 'Morning', 'Afternoon', 'Evening', 'Time'])
      expect(checked(seg)).toBe('time')
      const from = await mark()
      await click(option(seg, 'morning'))
      await waitFor(async () => (await db.tasks.get(id))?.day_part === 'morning', 'Morning written')
      expect(await queuedFields(id, from)).toEqual({ due: { date: '2026-10-14' }, day_part: 'morning', evening: false })
      expect(await oneBatch(id, from)).toBe(true)
      await waitFor(() => checked(seg) === 'morning' && !timeLine(seg), 'Morning selected, the time line gone')
      await undoLast(id)
      await waitFor(async () => (await db.tasks.get(id))?.due?.time === '14:00', 'undone')
      expect(await db.tasks.get(id)).toMatchObject({ day_part: null, evening: false })
      await waitFor(() => checked(seg) === 'time', 'Time selected again')
      await unmount()
    })

    it('adding a time: Time on a Morning task opens the line, a suggestion writes it with Any time, Floating at the line end', async () => {
      await partsOn()
      const id = await createTask({ title: 'Plan', due: { date: '2026-10-15' }, day_part: 'morning' })
      const { seg, unmount } = await mount(id)
      await waitFor(() => checked(seg) === 'morning', 'Morning selected')
      expect(timeLine(seg)).toBeNull()
      let from = await mark()
      await click(option(seg, 'time'))
      await waitFor(() => !!timeLine(seg)?.querySelector('[data-time-suggestion="09:00"]'), 'the time line')
      expect(checked(seg)).toBe('time')
      // Choosing Time writes nothing until a time is chosen.
      expect(await queuedFields(id, from)).toEqual({})
      await waitFor(() => document.activeElement === timeLine(seg)!.querySelector('input'), 'the time field focused')
      from = await mark()
      await click(timeLine(seg)!.querySelector('[data-time-suggestion="09:00"]')!)
      await waitFor(async () => (await db.tasks.get(id))?.due?.time === '09:00', 'the time written')
      expect(await queuedFields(id, from)).toEqual({ due: { date: '2026-10-15', time: '09:00' }, day_part: null, evening: false })
      expect(await oneBatch(id, from)).toBe(true)
      await waitFor(() => !!timeLine(seg)?.querySelector('[data-zone-inline]'), 'the zone at the line end')
      expect(timeLine(seg)!.querySelector('input')!.value).toBe('09:00')
      expect(timeLine(seg)!.querySelector('[data-time-suggestion]')).toBeNull()
      const zone = timeLine(seg)!.querySelector<HTMLButtonElement>('[data-zone-inline]')!
      // The visible word is in the name (WCAG 2.5.3); `z` is announced.
      expect(zone.textContent).toBe('Floating')
      expect(zone.getAttribute('aria-label')).toBe('Time zone: Floating')
      expect(zone.getAttribute('aria-keyshortcuts')).toBe('z')
      expect(seg('due').textContent).not.toMatch(/Add time|Remove time|Change/)
      await unmount()
    })

    // Issue 1320: the editor sets the date, then the time, in two writes.
    it('a day picked, then a time: the default for tasks with a time is added when only that default is set', async () => {
      await db.meta.put({ key: 'userId', value: 'u1' })
      await mutate('user_prefs', USER_PREFS_ID, { reminder_default_timed: '-30', reminder_default_dated: '' })
      const id = await createTask({ title: 'Plan' })
      const { seg, unmount } = await mount(id)
      await click(seg('due').querySelector('[data-date="2026-10-20"]')!)
      await waitFor(async () => (await db.tasks.get(id))?.due?.date === '2026-10-20', 'the date written')
      expect(await db.reminders.where('task_id').equals(id).count()).toBe(0)
      // The row is enabled once the control has drawn the date, not when it is stored.
      await waitFor(() => !option(seg, 'time').disabled, 'the row enabled')
      await click(option(seg, 'time'))
      await waitFor(() => !!timeLine(seg)?.querySelector('[data-time-suggestion="09:00"]'), 'the time line')
      await click(timeLine(seg)!.querySelector('[data-time-suggestion="09:00"]')!)
      await waitFor(async () => (await db.reminders.where('task_id').equals(id).toArray()).some((r) => r.offset_minutes === -30 && !r.deleted_at), 'the default reminder')
      expect(await db.reminders.where('task_id').equals(id).count()).toBe(1)
      await mutate('user_prefs', USER_PREFS_ID, { reminder_default_timed: '', reminder_default_dated: '' })
      await unmount()
    })

    it('a part replaces the time: Afternoon on a task due tomorrow at 19:30, Undo restores 19:30', async () => {
      await partsOn()
      const id = await createTask({ title: 'Plan', due: { date: '2026-10-15', time: '19:30' } })
      const { seg, unmount } = await mount(id)
      await waitFor(() => !!option(seg, 'afternoon'), 'Afternoon offered')
      await click(option(seg, 'afternoon'))
      await waitFor(async () => (await db.tasks.get(id))?.day_part === 'afternoon', 'Afternoon written')
      expect((await db.tasks.get(id))!.due).toEqual({ date: '2026-10-15' })
      await waitFor(() => !timeLine(seg), 'the time line gone')
      await undoLast(id)
      await waitFor(async () => (await db.tasks.get(id))?.due?.time === '19:30', 'undone')
      expect(dayPartOf((await db.tasks.get(id))!)).toBeNull()
      await unmount()
    })

    it('Any time removes the time and writes the Any time pairing', async () => {
      const id = await createTask({ title: 'Plan', due: { date: '2026-10-15', time: '08:00' } })
      const { seg, unmount } = await mount(id)
      const from = await mark()
      await click(option(seg, 'none'))
      await queued(id, from)
      expect(await queuedFields(id, from)).toEqual({ due: { date: '2026-10-15' }, day_part: null, evening: false })
      await unmount()
    })

    it('both stored (an older client): Evening selected with the time line, nothing written until a choice', async () => {
      const id = await createTask({ title: 'Plan', due: { date: '2026-10-15', time: '08:00' }, evening: true })
      const from = await mark()
      const { seg, unmount } = await mount(id)
      expect(checked(seg)).toBe('evening')
      expect(timeLine(seg)!.querySelector('input')!.value).toBe('08:00')
      expect(await queuedFields(id, from)).toEqual({})
      // Time keeps the time and clears the part.
      await click(option(seg, 'time'))
      await queued(id, from)
      expect(await queuedFields(id, from)).toEqual({ due: { date: '2026-10-15', time: '08:00' }, day_part: null, evening: false })
      await unmount()
    })

    it('typed date and time: tomorrow 3pm on an evening task writes date, time and Any time at once; one Undo restores Evening', async () => {
      const id = await createTask({ title: 'Plan', due: { date: '2026-10-20' }, evening: true })
      const { seg, unmount } = await mount(id)
      const field = seg('due').querySelector<HTMLInputElement>('[data-date-words]')!
      const from = await mark()
      await type(field, 'tomorrow 3pm')
      await waitFor(() => seg('due').querySelector('[data-date-preview]')!.textContent!.includes('15:00'), 'the preview')
      await key(field, 'Enter')
      await waitFor(async () => (await db.tasks.get(id))?.due?.time === '15:00', 'the date and time written')
      expect(await queuedFields(id, from)).toEqual({ due: { date: '2026-10-15', time: '15:00' }, day_part: null, evening: false })
      expect(await oneBatch(id, from)).toBe(true)
      await waitFor(() => checked(seg) === 'time' && timeLine(seg)?.querySelector('input')?.value === '15:00', 'Time selected with 15:00')
      await undoLast(id)
      await waitFor(async () => (await db.tasks.get(id))?.evening === true, 'undone')
      expect((await db.tasks.get(id))!.due).toEqual({ date: '2026-10-20' })
      await unmount()
    })

    it('keyboard: one tab stop, arrows choose (writing each choice), Time opens the line without taking focus; passes axe', async () => {
      const id = await createTask({ title: 'Plan', due: { date: '2026-10-15' } })
      const { seg, unmount } = await mount(id)
      expect([...row(seg).querySelectorAll('[role="radio"]')].filter((b) => b.getAttribute('tabindex') === '0').map((b) => b.getAttribute('data-segment'))).toEqual(['none'])
      option(seg, 'none').focus()
      await key(option(seg, 'none'), 'ArrowRight')
      await waitFor(async () => (await db.tasks.get(id))?.evening === true && checked(seg) === 'evening', 'Evening by keyboard')
      expect(document.activeElement).toBe(option(seg, 'evening'))
      await key(option(seg, 'evening'), 'ArrowRight')
      await waitFor(() => !!timeLine(seg), 'the time line')
      expect(document.activeElement).toBe(option(seg, 'time'))
      expect(checked(seg)).toBe('time')
      const axe = (await import('axe-core')).default
      const res = await axe.run(seg('due'), { rules: { 'color-contrast': { enabled: false } } })
      expect(res.violations.map((v) => v.id)).toEqual([])
      await unmount()
    })
  })

  // OpenSpec change multi-day-tasks, D2 ("Making a task multi-day").
  describe('Multi-day', () => {
    const multiDay = (seg: (n: string) => HTMLElement) => seg('start').querySelector<HTMLElement>('[data-multi-day] [role="switch"]')
    it('is offered only with a do-on date', async () => {
      const id = await createTask({ title: 'Plan' })
      const { seg, unmount } = await mount(id, 'start')
      expect(multiDay(seg)).toBeNull()
      await unmount()
    })

    it('turned on without a start writes the day before and the flag in one batch, and focuses the start date', async () => {
      const id = await createTask({ title: 'Trip', due: { date: '2026-11-05' } })
      const { seg, unmount } = await mount(id, 'start')
      const from = await mark()
      await click(multiDay(seg)!)
      await queued(id, from)
      await waitFor(async () => (await db.tasks.get(id))?.span === true, 'the flag')
      expect(await queuedFields(id, from)).toEqual({ start: '2026-11-04', span: true })
      // One step of undo history (undo-start-zone).
      await waitFor(async () => (await db.assistantUndo.count()) === 1, 'one step')
      expect((await db.assistantUndo.toArray()).map((s) => s.label)).toEqual(['Rescheduled'])
      const ops = (await db.outbox.toArray()).slice(from).filter((o) => o.entityId === id)
      expect(new Set(ops.map((o) => o.ts)).size).toBe(1)
      await waitFor(() => document.activeElement === seg('start').querySelector('input'), 'the start date focused')
      await waitFor(() => /4\s?–\s?5/.test(seg('start').querySelector('[data-multi-day]')!.textContent ?? ''), 'the range')
      await unmount()
    })

    it('turned on with an earlier start writes only the flag', async () => {
      const id = await createTask({ title: 'Trip', start: '2026-11-03', due: { date: '2026-11-05' } })
      const { seg, unmount } = await mount(id, 'start')
      const from = await mark()
      await click(multiDay(seg)!)
      await queued(id, from)
      expect(await queuedFields(id, from)).toEqual({ span: true })
      await unmount()
    })

    it('turned off writes only the flag; the start stays', async () => {
      const id = await createTask({ title: 'Trip', start: '2026-11-03', due: { date: '2026-11-05' }, span: true })
      const { seg, unmount } = await mount(id, 'start')
      const from = await mark()
      expect(multiDay(seg)!.getAttribute('aria-checked')).toBe('true')
      await click(multiDay(seg)!)
      await queued(id, from)
      expect(await queuedFields(id, from)).toEqual({ span: false })
      expect((await db.tasks.get(id))!.start).toBe('2026-11-03')
      await unmount()
    })
  })
})

// OpenSpec change zone-time-field (GitHub issue 1581): a due fixed to another zone is read
// and edited in that zone's clock, with the viewer's time as the hint. The tests run in UTC.
describe('Do on: a due fixed to another zone', () => {
  const MX = 'America/Mexico_City'
  const timeInput = (seg: (n: string) => HTMLElement) => seg('due').querySelector<HTMLInputElement>('[data-due-time] input')!
  const hint = (seg: (n: string) => HTMLElement) => seg('due').querySelector('[data-your-time]')?.textContent

  it("shows the time there, the viewer's time as the hint, and a typed time means that zone's clock", async () => {
    const id = await createTask({ title: 'Call Ana', due: { date: '2026-11-20', time: '20:00', tz: MX } })
    const { seg, unmount } = await mount(id)
    expect(timeInput(seg).value).toBe('20:00')
    // 20:00 in Mexico City is 02:00 the next day in UTC.
    expect(hint(seg)).toMatch(/^02:00 \(.+\) your time$/)
    const from = await mark()
    await type(timeInput(seg), '21:00')
    await key(timeInput(seg), 'Enter')
    await queued(id, from)
    expect((await queuedFields(id, from)).due).toEqual({ date: '2026-11-20', time: '21:00', tz: MX })
    await waitFor(() => /^03:00 \(.+\) your time$/.test(hint(seg) ?? ''), 'the hint follows')
    await unmount()
  })

  it("a floating due and one fixed to the viewer's zone show no hint", async () => {
    for (const due of [{ date: '2026-11-20', time: '20:00' }, { date: '2026-11-20', time: '20:00', tz: 'UTC' }]) {
      const id = await createTask({ title: 'Plan', due })
      const { seg, unmount } = await mount(id)
      expect(timeInput(seg).value).toBe('20:00')
      expect(seg('due').querySelector('[data-your-time]')).toBeNull()
      await unmount()
    }
  })
})

it('keeps Do on empty during a delayed clear and restores the saved date on refusal', async () => {
  const id = await createTask({ title: 'Plan', due: { date: '2026-11-09' }, start: '2026-11-02' })
  const task = (await db.tasks.get(id))!
  let refuse: (() => void) | undefined
  const save = vi.spyOn(undoable, 'setDueWithUndo').mockImplementationOnce(async (_, __, restore) => { refuse = restore })
  const r = await render(<WhenControl task={task} segment="due" />)
  try {
    const input = r.container.querySelector<HTMLInputElement>('[data-date-words]')!
    await type(input, '')
    input.blur()
    await flush()
    expect(save).toHaveBeenCalledOnce()
    expect(input.value).toBe('')
    expect(refuse).toBeDefined()
    refuse!()
    await flush()
    expect(input.value).toContain('9')
    await r.rerender(<WhenControl task={task} segment="start" />)
    expect(r.container.querySelector<HTMLInputElement>('[data-date-words]')!.value).toContain('02')
  } finally {
    save.mockRestore()
    await r.unmount()
  }
})

it('keeps the date input above the shortcuts on each date tab', async () => {
  const id = await createTask({ title: 'Plan' })
  const { seg, unmount } = await mount(id)
  for (const name of ['due', 'start', 'deadline']) {
    const panel = seg(name)
    expect(panel.querySelector('[data-date-picker] > :first-child [data-date-words]')).toBeTruthy()
    expect(panel.querySelector('[data-quick-choices]')).toBeTruthy()
  }
  expect(seg('start').querySelector<HTMLInputElement>('[data-date-words]')!.placeholder).toBe('No start date')
  await unmount()
})

it('previews renewals, saves the date and rule together and undoes both', async () => {
  const due = { date: '2026-12-25', time: '09:30' }
  const id = await createTask({ title: 'Subscription', due })
  await mutate('task', id, { recurrence: 'every 25th until 2028-11-23' })
  const { seg, unmount } = await mount(id, 'repeat')
  await waitFor(() => !!seg('repeat').querySelector('[data-renewal]'))
  const box = seg('repeat').querySelector('[data-renewal]')!
  const [date, end] = box.querySelectorAll<HTMLInputElement>('input')
  expect(date.value).toBe(due.date)
  expect(end.value).toBe('2028-11-23')
  await click(box.querySelector('[data-months="6"]')!)
  await type(date, '2027-05-25')
  expect(box.querySelector('[data-renewal-preview]')?.textContent).toContain('2027-11-25')
  expect(box.querySelector('[data-renewal-preview]')?.textContent).not.toContain('2028-11-25')
  expect((await db.tasks.get(id))?.due).toEqual(due)
  await type(end, '2027-01-01')
  expect(box.querySelector<HTMLButtonElement>('[data-apply-renewal]')?.disabled).toBe(true)
  await type(end, '2029-11-25')
  await click(box.querySelector('[data-apply-renewal]')!)
  await waitFor(async () => (await db.assistantUndo.count()) === 1)
  expect(await db.tasks.get(id)).toMatchObject({ due: { ...due, date: '2027-05-25' }, recurrence: 'every 6 months until 2029-11-25' })
  await undoBatch((await db.assistantUndo.toArray())[0].id)
  expect(await db.tasks.get(id)).toMatchObject({ due, recurrence: 'every 25th until 2028-11-23' })
  await unmount()
})

it('lists every May 25 from today through the final year and saves one relative alert with the series', async () => {
  const id = await createTask({ title: 'Renew' })
  const { seg, unmount } = await mount(id, 'repeat')
  const box = () => seg('repeat').querySelector('[data-renewal]')!
  await waitFor(() => !!box())
  await click(box().querySelector('[data-months="12"]')!)
  const selects = box().querySelectorAll('select')
  for (const [i, value] of ['5', '25', '2030-12-31'].entries()) {
    selects[i].value = value
    selects[i].dispatchEvent(new Event('change', { bubbles: true }))
    await flush()
  }
  const list = () => [...box().querySelectorAll('[data-renewal-preview] li')].map(li => li.textContent)
  const expected = [2027, 2028, 2029, 2030].map(y => y + '-05-2509:00')
  expect(list()).toEqual(expected)
  expect(await db.reminders.count()).toBe(0)
  await waitFor(() => !box().querySelector<HTMLButtonElement>('[data-apply-renewal]')!.disabled)
  await click(box().querySelector('[data-apply-renewal]')!)
  await waitFor(async () => await db.assistantUndo.count() === 1)
  expect(await db.tasks.get(id)).toMatchObject({ due: { date: '2027-05-25' }, recurrence: 'every year until 2030-12-31' })
  expect(await db.reminders.toArray()).toMatchObject([{ task_id: id, kind: 'relative', offset_minutes: 0, fire_at: new Date(2027, 4, 25, 9).getTime() }])
  await waitFor(() => box().querySelector<HTMLButtonElement>('[data-apply-renewal]')!.disabled && list().join() === expected.join())
  await undoBatch((await db.assistantUndo.toArray())[0].id)
  expect(await db.tasks.get(id)).toMatchObject({ due: null, recurrence: null })
  expect((await db.reminders.toArray()).filter(r => !r.deleted_at)).toHaveLength(0)
  await unmount()
})

it('includes the current renewal, respects the final day and expands open schedules without saving', async () => {
  const id = await createTask({ title: 'Subscription', due: { date: '2026-12-25' } })
  await mutate('task', id, { recurrence: 'every 25th until 2027-11-23' })
  const { seg, unmount } = await mount(id, 'repeat')
  await waitFor(() => !!seg('repeat').querySelector('[data-renewal]'))
  const box = seg('repeat').querySelector('[data-renewal]')!
  const dates = () => [...box.querySelectorAll('[data-renewal-preview] li')].map(li => li.textContent)
  const end = box.querySelectorAll<HTMLInputElement>('input')[1]
  expect(dates()).toHaveLength(11)
  expect(dates()[0]).toBe('2026-12-25')
  expect(dates().at(-1)).toBe('2027-10-25')
  expect(box.textContent).toContain('All dates (11)')
  await type(end, '2027-11-25')
  expect(dates().at(-1)).toBe('2027-11-25')
  await click(box.querySelector('[data-months="3"]')!)
  expect(dates()).toEqual(['2026-12-25', '2027-03-25', '2027-06-25', '2027-09-25'])
  await type(end, '')
  expect(dates()).toHaveLength(12)
  await click(box.querySelector('[data-renewal-preview] button')!)
  expect(dates()).toHaveLength(24)
  expect((await db.tasks.get(id))?.recurrence).toBe('every 25th until 2027-11-23')
  await unmount()
})

it('shows the current training day and every remaining Monday and Thursday through the end', async () => {
  const id = await createTask({ title: 'Training', due: { date: '2026-12-24' } })
  await mutate('task', id, { recurrence: 'every monday, thursday until 2027-01-23' })
  const { seg, unmount } = await mount(id, 'repeat')
  const times = () => [...seg('repeat').querySelectorAll('[data-recurrence-preview] time')].map(t => t.textContent)
  await waitFor(() => times().length > 0)
  expect(times()).toEqual(['2026-12-24', '2026-12-28', '2026-12-31', '2027-01-04', '2027-01-07',
    '2027-01-11', '2027-01-14', '2027-01-18', '2027-01-21'])
  expect(seg('repeat').textContent).toContain('All dates (9)')
  await unmount()
})

it('shows dates for a weekly preset even with the custom editor closed', async () => {
  const id = await createTask({ title: 'Routine', due: { date: '2026-12-24' } })
  await mutate('task', id, { recurrence: 'every thursday' })
  const { seg, unmount } = await mount(id, 'repeat')
  const times = () => seg('repeat').querySelectorAll('[data-recurrence-preview] time')
  await waitFor(() => times().length === 12)
  expect(seg('repeat').querySelector('[data-preset="weekly"]')?.getAttribute('aria-checked')).toBe('true')
  await click(seg('repeat').querySelector('[data-recurrence-preview] button')!)
  expect(times()).toHaveLength(24)
  await unmount()
})

it('links an existing weekly rule only when requested and shows the fourteen Sundays', async () => {
  const id = await createTask({ title: 'Practice', due: { date: '2026-12-27' }, deadline: '2027-04-01' })
  await mutate('task', id, { recurrence: 'every sunday' })
  const { seg, unmount } = await mount(id, 'repeat')
  const select = () => seg('repeat').querySelector<HTMLSelectElement>('[data-repeat-end]')!
  expect(select().value).toBe('forever')
  const pick = (value: string) => {
    const field = select()
    field.value = value
    field.dispatchEvent(new Event('change', { bubbles: true }))
  }
  pick('deadline')
  const times = () => seg('repeat').querySelectorAll('[data-recurrence-preview] time')
  await waitFor(() => times().length === 14)
  expect(times()[13].textContent).toBe('2027-03-28')
  expect((await db.tasks.get(id))?.recurrence).toBe('every sunday until 2027-04-01')
  pick('forever')
  await waitFor(() => times().length === 12)
  expect((await db.tasks.get(id))?.recurrence).toBe('every sunday')
  await unmount()
})

it('defaults a new weekly preset to the deadline', async () => {
  const id = await createTask({ title: 'Practice', due: { date: '2026-12-27' }, deadline: '2027-04-01' })
  const { seg, unmount } = await mount(id, 'repeat')
  await click(seg('repeat').querySelector('[data-preset="weekly"]')!)
  await waitFor(() => !!seg('repeat').querySelector('[data-repeat-end]'))
  expect((await db.tasks.get(id))?.recurrence).toBe('every sunday until 2027-04-01')
  await unmount()
})

it('defaults a monthly renewal to the deadline and supports a separate end in one apply', async () => {
  const id = await createTask({ title: 'Practice', due: { date: '2026-12-27' }, deadline: '2027-04-01' })
  const { seg, unmount } = await mount(id, 'repeat')
  await waitFor(() => !!seg('repeat').querySelector('[data-renewal]'))
  const box = seg('repeat').querySelector('[data-renewal]')!
  await click(box.querySelector('[data-months="1"]')!)
  const end = box.querySelectorAll<HTMLInputElement>('input')[1]
  expect(end.value).toBe('2027-04-01')
  expect(box.querySelectorAll('[data-renewal-preview] time')).toHaveLength(4)
  await type(end, '2027-03-01')
  await click(box.querySelector('[data-apply-renewal]')!)
  await waitFor(() => !!seg('repeat').querySelector('[data-rule-words]'))
  expect((await db.tasks.get(id))?.recurrence).toBe('every 27th until 2027-03-01')
  await unmount()
})
