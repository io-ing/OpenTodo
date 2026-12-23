// Isolated deployment regression: never writes to the user's running server.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { loadPlaywright, launch, startServer } from './lib/harness.mjs'
import { seed } from './ux-audit/seed.mjs'
import { openScreen } from './ux-audit/layout-screens.mjs'

const pw = await loadPlaywright(), server = await startServer(), browser = await launch(pw)
const out = process.env.OUT ?? 'shots/planning-controls-scenario'
mkdirSync(out, { recursive: true })
let llmServer
try {
  const state = await seed({ base: server.base, pw }); llmServer = state.llm
  const setup = await browser.newContext({ storageState: state.storageState })
  const call = async (method, path, data) => {
    const response = await setup.request.fetch(server.base + '/api/v1' + path, { method, data, headers: { Origin: server.base } })
    assert.ok(response.ok(), `${method} ${path}: ${response.status()}`)
    return response.json()
  }
  const day = new Date().toISOString().slice(0, 10)
  const first = await call('POST', '/projects', { name: '学习计划' })
  const second = await call('POST', '/projects', { name: '训练计划' })
  const parent = await call('POST', '/tasks', { title: 'Study parent', project_id: first.id, due: { date: day } })
  const child = await call('POST', '/tasks', { title: 'Independent child', project_id: first.id, parent_id: parent.id, due: { date: day } })
  const done = await call('POST', '/tasks', { title: 'Already done child', project_id: first.id, parent_id: parent.id, due: { date: day } })
  await call('PATCH', `/tasks/${done.id}`, { completed_at: 1 })
  const series = await call('POST', '/tasks', { title: 'Weekly training', project_id: second.id, due: { date: day }, recurrence: 'every week for 40 times' })
  for (const width of (process.env.WIDTHS ?? '1280,390').split(',').map(Number)) for (const theme of (process.env.THEMES ?? 'light,dark').split(',')) {
    const ctx = await browser.newContext({ storageState: state.storageState, viewport: { width, height: 900 }, colorScheme: theme,
      locale: 'en-GB', timezoneId: 'UTC', hasTouch: width < 768, isMobile: width < 768, reducedMotion: 'reduce' })
    const page = await ctx.newPage(), errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await openScreen(page, server.base + '/day')
    await page.waitForFunction(() => localStorage.getItem('ot.calendar.mode') === 'day')
    await openScreen(page, server.base + '/calendar')
    await page.waitForURL('**/month')
    await page.locator('[data-all-projects-timeline]').waitFor()
    await page.screenshot({ path: `${out}/month-${width}-${theme}.png`, fullPage: true })
    await page.locator('[data-all-projects-timeline]').click()
    await page.locator('[data-all-projects-timeline-view] [data-timeline]').waitFor()
    for (const id of [parent.id, child.id, done.id, series.id]) await page.locator(`[data-timeline-row="${id}"]`).waitFor()
    await page.waitForFunction(() => document.querySelectorAll('[data-occurrence-state="future"]').length >= 39)
    await page.screenshot({ path: `${out}/all-projects-${width}-${theme}.png`, fullPage: true })
    await openScreen(page, `${server.base}/project/${first.id}`)
    const layouts = page.locator('[data-project-layouts]')
    for (const name of ['Board', 'Timeline', 'Calendar', 'List']) {
      await layouts.getByRole('radio', { name, exact: true }).click()
      await page.waitForFunction((name) => [...document.querySelectorAll('[data-project-layouts] [role="radio"]')].some((b) => b.textContent === name && b.getAttribute('aria-checked') === 'true'), name)
      if (name === 'Timeline') await page.locator('[data-timeline]').waitFor()
      if (name === 'Calendar') await page.locator('[data-project-calendar]').waitFor()
      assert.equal(new URL(page.url()).pathname, `/project/${first.id}`)
    }
    await page.screenshot({ path: `${out}/project-${width}-${theme}.png`, fullPage: true })
    // Complete offline, sync, verify the server received only the parent's completion.
    await ctx.setOffline(true)
    await page.locator(`[data-task-id="${parent.id}"]`).getByRole('button', { name: /^Complete / }).click()
    await ctx.setOffline(false)
    for (let i = 0; i < 40 && !(await call('GET', `/tasks/${parent.id}`)).completed_at; i++) await page.waitForTimeout(250)
    assert.ok((await call('GET', `/tasks/${parent.id}`)).completed_at)
    assert.equal((await call('GET', `/tasks/${child.id}`)).completed_at ?? null, null)
    assert.equal((await call('GET', `/tasks/${done.id}`)).completed_at, 1)
    await call('PATCH', `/tasks/${parent.id}`, { completed_at: null })
    assert.equal((await call('GET', `/tasks/${child.id}`)).completed_at ?? null, null)
    assert.equal((await call('GET', `/tasks/${done.id}`)).completed_at, 1)
    assert.deepEqual(errors, [])
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2)
    assert.equal(overflow, false, `page overflow at ${width}`)
    console.log(`${width} ${theme}: month entry, global timeline, four direct layouts, independent offline completion passed`)
    await ctx.close()
  }
  await setup.close()
} finally {
  await browser.close(); llmServer?.close(); await server.stop()
}
