// Complete learning plans: isolated browser regression and review screenshots.
// Uses a fresh local server only; never points at a user's deployed database.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { loadPlaywright, launch, startServer } from './lib/harness.mjs'
import { seed } from './ux-audit/seed.mjs'
import { chooseLayout, openScreen } from './ux-audit/layout-screens.mjs'

const pw = await loadPlaywright()
const server = await startServer()
const browser = await launch(pw)
const out = process.env.OUT ?? 'shots/learning-plan-scenario'
mkdirSync(out, { recursive: true })
let llmServer
try {
  const state = await seed({ base: server.base, pw })
  llmServer = state.llm
  const setup = await browser.newContext({ storageState: state.storageState })
  const call = async (method, path, data) => {
    const response = await setup.request.fetch(server.base + '/api/v1' + path, { method, data, headers: { Origin: server.base } })
    assert.ok(response.ok(), `${method} ${path}: ${response.status()} ${await response.text()}`)
    return response.json()
  }
  const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10)
  const project = await call('POST', '/projects', { name: '一年学习计划', color: 'blue' })
  const parent = await call('POST', '/tasks', { title: '系统学习与训练', project_id: project.id, start: day(-90), due: { date: day(280) } })
  const titles = ['基础课程', '阅读与笔记', '每周训练', '阶段练习', '项目实践', '总结复盘']
  const children = []
  for (const [i, title] of titles.entries()) {
    children.push(await call('POST', '/tasks', { title, project_id: project.id, parent_id: parent.id, position: i + 1,
      due: { date: day(i === 2 ? -84 : -70 + i * 60) }, ...(i === 2 ? { recurrence: 'every week for 64 times' } : {}) }))
  }
  await call('PATCH', `/tasks/${children[0].id}`, { completed_at: Date.now() - 60 * 86400000 })
  const training = children[2]
  for (let i = 0; i < 12; i++) {
    // Backfill one recorded training at a time through the regular API: completing
    // an overdue current occurrence otherwise advances straight to the present.
    await call('PATCH', `/tasks/${training.id}`, { due: { date: day(-84 + i * 7) } })
    await call('POST', `/tasks/${training.id}/occurrences/${day(-84 + i * 7)}/complete`, { completed_at: Date.now() - (82 - i * 7) * 86400000 })
  }
  await setup.close()

  for (const width of (process.env.WIDTHS ?? '1280,390').split(',').map(Number)) for (const theme of (process.env.THEMES ?? 'light,dark').split(',')) {
    const ctx = await browser.newContext({ storageState: state.storageState, viewport: { width, height: 900 }, colorScheme: theme,
      locale: 'en-GB', timezoneId: 'UTC', hasTouch: width < 768, isMobile: width < 768, reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await openScreen(page, `${server.base}/project/${project.id}`)
    await page.locator(`[data-task-id="${parent.id}"]`).waitFor()
    await chooseLayout(page, 'Timeline')
    await page.locator('[data-timeline]').waitFor()
    for (const button of await page.getByRole('button', { name: 'Dismiss', exact: true }).all()) if (await button.isVisible()) await button.click()
    await page.getByRole('button', { name: 'Fit', exact: true }).click()
    await page.waitForFunction(() => document.querySelectorAll('[data-occurrence-state="future"]').length > 31)
    await page.waitForFunction(() => { const el = document.querySelector('[data-timeline] [role="grid"]'); return el.scrollWidth <= el.clientWidth + 2 })
    assert.equal(await page.locator(`[data-timeline-row="${training.id}"]`).count(), 1)
    assert.equal(await page.locator('[data-occurrence-state="completed"]').count(), 13)
    await page.screenshot({ path: `${out}/timeline-${width}-${theme}.png`, fullPage: true })
    // Zoom, reach an edge, and verify the axis expands without removing history.
    await page.getByRole('button', { name: 'Zoom in', exact: true }).click()
    const end = await page.locator('[data-timeline]').getAttribute('data-range-to')
    await page.locator('[data-timeline] [role="grid"]').evaluate((el) => { el.scrollLeft = el.scrollWidth; el.dispatchEvent(new Event('scroll')) })
    await page.waitForFunction((old) => document.querySelector('[data-timeline]').getAttribute('data-range-to') > old, end)
    await page.getByRole('button', { name: 'Fit', exact: true }).click()
    // All past and future dates remain inspectable when offline.
    await ctx.setOffline(true)
    await page.locator('[data-occurrence-state="future"]').first().click({ force: true })
    await page.locator('[data-plan-occurrence]').waitFor()
    await page.getByRole('button', { name: 'Skip this occurrence' }).waitFor()
    await page.getByRole('button', { name: 'Skip this occurrence' }).click()
    await page.waitForFunction(() => document.querySelectorAll('[data-occurrence-state="skipped"]').length === 1)
    await page.getByRole('button', { name: 'Undo', exact: true }).click()
    await page.waitForFunction(() => document.querySelectorAll('[data-occurrence-state="skipped"]').length === 0)
    const firstFuture = page.locator('[data-occurrence-state="future"]').first()
    const original = await firstFuture.getAttribute('data-bar')
    const planned = (await firstFuture.getAttribute('aria-label')).slice(0, 10)
    const moved = new Date(Date.parse(planned) + 86400000).toISOString().slice(0, 10)
    await firstFuture.click({ force: true })
    await page.getByRole('button', { name: 'Move to…', exact: true }).click()
    await page.locator('[data-move-occurrence] input[type="date"]').fill(moved)
    await page.getByRole('button', { name: 'Move', exact: true }).click()
    await page.locator(`[data-occurrence-state="current"][aria-label^="${moved}"]`).waitFor()
    assert.equal(await page.locator(`[data-bar="${original}"]`).count(), 0)
    await page.getByRole('button', { name: 'Undo', exact: true }).click()
    await page.locator(`[data-occurrence-state="current"][aria-label^="${planned}"]`).waitFor()
    await ctx.setOffline(false)
    // Structural child progress excludes all twelve historical occurrences.
    await openScreen(page, `${server.base}/task/${parent.id}`)
    await page.locator('[data-recurring-schedule]').waitFor()
    await page.waitForFunction(() => document.querySelectorAll('[data-subtask-row]').length === 6)
    await page.getByRole('button', { name: 'Recurring schedule', exact: true }).click()
    await page.locator('[data-recurring-schedule] li').first().waitFor()
    assert.equal(await page.locator('[data-recurring-schedule] li').count(), 50)
    await page.locator('[data-recurring-schedule]').getByRole('button', { name: 'Show more' }).click()
    assert.equal(await page.locator('[data-recurring-schedule] li').count(), 64)
    await page.evaluate(() => { for (const el of document.querySelectorAll('*')) if (el.scrollTop) el.scrollTop = 0 })
    await page.screenshot({ path: `${out}/schedule-${width}-${theme}.png`, fullPage: true })
    const schedule = page.locator('[data-recurring-schedule]')
    if (width < 768) {
      await schedule.evaluate((el) => { el.style.scrollMarginTop = '60px'; el.scrollIntoView({ block: 'start' }) })
      await page.screenshot({ path: `${out}/schedule-dates-${width}-${theme}.png`, fullPage: true })
    }
    await schedule.getByLabel('From', { exact: true }).fill(day(0))
    await schedule.getByLabel('To', { exact: true }).fill(day(28))
    await page.waitForFunction(() => document.querySelectorAll('[data-recurring-schedule] li').length === 5)

    assert.deepEqual(errors, [])
    await ctx.close()
    console.log(`learning-plan: ${width} ${theme} passed (range, history, offline skip/move/undo, six children, 64 occurrences, date filter)`)
  }
} finally {
  llmServer?.close()
  await browser.close()
  await server.stop()
}
