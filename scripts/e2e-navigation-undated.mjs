// Navigation and date-absence filtering against an isolated seeded server.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { loadPlaywright, launch, startServer } from './lib/harness.mjs'
import { seed } from './ux-audit/seed.mjs'
const pw = await loadPlaywright(), server = await startServer(), browser = await launch(pw)
const out = process.env.OUT ?? 'shots/navigation-scenario'
mkdirSync(out, { recursive: true })
let llm
try {
  const state = await seed({ base: server.base, pw }); llm = state.llm
  const api = await browser.newContext({ storageState: state.storageState })
  const call = async (method, path, data) => {
    const r = await api.request.fetch(server.base + '/api/v1' + path, { method, data, headers: { Origin: server.base } })
    assert.ok(r.ok(), `${method} ${path}: ${r.status()}`)
    return r.json()
  }
  const project = await call('POST', '/projects', { name: 'Planning navigation' })
  const undated = await call('POST', '/tasks', { title: 'No dates anywhere', project_id: project.id })
  const excluded = []
  for (const [title, patch] of [['Due only', { due: { date: '2026-12-11' } }], ['Start only', { start: '2026-12-12' }], ['Deadline only', { deadline: '2026-12-13' }], ['Someday only', { start: 'someday' }]]) {
    excluded.push((await call('POST', '/tasks', { title, project_id: project.id, ...patch })).id)
  }
  for (const lang of (process.env.LANGS ?? 'en,zh').split(',')) {
    await call('POST', '/sync', { device: 'navigation-check', cursor: 0, ops: [{ id: `language-${lang}-${Date.now()}`, entity: 'user_prefs', entityId: 'me', field: 'language', value: lang, ts: Date.now(), device: 'navigation-check' }] })
    for (const width of [1280, 390]) for (const theme of ['light', 'dark']) {
      const ctx = await browser.newContext({ storageState: state.storageState, viewport: { width, height: 900 }, colorScheme: theme, locale: 'en-GB', timezoneId: 'UTC', hasTouch: width < 768, isMobile: width < 768, reducedMotion: 'reduce' })
      await ctx.addInitScript((language) => { localStorage.setItem('opentodo.lang', language); localStorage.setItem('ot.sidebar.group.schedule', '1') }, lang)
      const p = await ctx.newPage(), errors = []
      p.on('pageerror', (e) => errors.push(e.message))
      await p.goto(server.base + '/views', { waitUntil: 'domcontentloaded' })
      await p.locator('[data-undated-view]').waitFor()
      const openSidebar = async () => {
        if (width < 768) await p.getByRole('button', { name: lang === 'en' ? 'Open menu' : '打开菜单', exact: true }).click()
      }
      await openSidebar()
      const side = p.locator('aside[data-sidebar]')
      const destinations = await side.locator('[data-sidebar-primary] [data-destination]').evaluateAll((els) => els.map((el) => el.dataset.destination))
      assert.equal(destinations.indexOf('timeline'), destinations.indexOf('month') + 1)
      await p.screenshot({ path: `${out}/sidebar-${width}-${theme}-${lang}.png` })
      await side.locator('[data-destination="timeline"]').click()
      await p.locator('[data-all-projects-timeline-view] [data-timeline-row]').first().waitFor()
      assert.equal(new URL(p.url()).pathname, '/timeline')
      await openSidebar()
      assert.equal(await side.locator('[data-destination="timeline"]').getAttribute('aria-current'), 'page')
      assert.notEqual(await side.locator('[data-destination="month"]').getAttribute('aria-current'), 'page')
      await side.locator('[data-destination="month"]').click()
      await p.waitForURL('**/month')
      if (width >= 768) {
        await side.locator('[data-schedule-calendar]').click()
        await p.waitForURL('**/day')
      }
      await p.goto(server.base + '/views', { waitUntil: 'domcontentloaded' })
      await p.locator('[data-undated-view] button').click()
      assert.equal(new URL(p.url()).searchParams.get('q'), 'no date & no start & no deadline')
      await p.locator(`[data-task-id="${undated.id}"]`).waitFor()
      for (const id of excluded) assert.equal(await p.locator(`[data-task-id="${id}"]`).count(), 0)
      // Offline reload needs the installed app shell, not merely a rendered page.
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
      await p.waitForFunction(() => !!navigator.serviceWorker.controller)
      await ctx.setOffline(true)
      await p.reload({ waitUntil: 'domcontentloaded' })
      await p.locator(`[data-task-id="${undated.id}"]`).waitFor()
      for (const id of excluded) assert.equal(await p.locator(`[data-task-id="${id}"]`).count(), 0, `dated task returned after offline reload: ${id}`)
      await p.screenshot({ path: `${out}/undated-${width}-${theme}-${lang}.png` })
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2), false)
      assert.deepEqual(errors, [])
      await ctx.close()
      console.log(`${width} ${theme} ${lang}: direct sidebar timeline, distinct calendars, exact undated filter and offline reload passed`)
    }
  }
  await api.close()
} finally { await browser.close(); llm?.close(); await server.stop() }
