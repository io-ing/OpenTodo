// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../lib/db'
import { resetDeviceId } from '../lib/ops'
import { render } from '../ui/test-utils'
import { TasksSection } from './TasksSettings'

beforeEach(async () => {
  await db.delete()
  await db.open()
  resetDeviceId()
})

describe('Settings → General → Tasks (keep-open-subtasks)', () => {
  it('explains independent completion and offers no cascade switch', async () => {
    const r = await render(<TasksSection />)
    expect(r.container.textContent).toContain('Parent tasks and subtasks complete independently.')
    expect(r.container.querySelector('[role="switch"]')).toBeNull()
    await r.unmount()
  })
})
