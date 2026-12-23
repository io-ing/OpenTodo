// Collapsed tree rows, per device: a project's list, the Inbox, Today and Upcoming
// with Nest subtasks, and a saved view with Nest subtasks share one set of ids.
import { useCallback, useState } from 'react'
import { useResetOnChange } from '../../lib/useResetOnChange'
import { readJSON, writeJSON } from '../../lib/deviceStorage'

const COLLAPSE_KEY = 'opentodo.collapsed'

function loadCollapsed(key: string): Set<string> {
  return new Set(readJSON<string[]>(key, [], (v) => (Array.isArray(v) ? v as string[] : null)))
}

function saveCollapsed(key: string, set: Set<string>) {
  writeJSON(key, [...set]) // per-device convenience only; losing it is harmless
}

/** Collapsed tree rows (and the open Blocked group), per device. */
export function useCollapsedRows(timeline = false) {
  const key = timeline ? 'opentodo.timeline.collapsed' : COLLAPSE_KEY
  const [collapsed, setCollapsed] = useState(() => loadCollapsed(key))
  useResetOnChange([key], () => setCollapsed(loadCollapsed(key)))
  const updateCollapsed = useCallback((changes: ReadonlyMap<string, boolean | undefined>) => {
    setCollapsed((prev) => {
      const next = new Set(prev)
      for (const [id, force] of changes) {
        if (force ?? !next.has(id)) next.add(id)
        else next.delete(id)
      }
      saveCollapsed(key, next)
      return next
    })
  }, [key])
  const toggleCollapsed = useCallback((id: string, force?: boolean) => {
    updateCollapsed(new Map([[id, force]]))
  }, [updateCollapsed])
  return { collapsed, toggleCollapsed, updateCollapsed }
}
