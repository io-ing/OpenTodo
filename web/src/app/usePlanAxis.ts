import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { addDaysISO, daysBetweenISO } from '../lib/dates'
import { useDateTimeFormat } from './DateTimePrefsProvider'
import { planRange, type PlanRange } from '../lib/learningPlan'
import { PX_PER_DAY } from '../lib/timeline'
import type { Task } from '../lib/types'
import { setTimelineZoom, useTimelineZoom } from './timelineZoom'

/** Horizontal windowing keeps long plans cheap; extending left preserves the visible date. */
export function usePlanAxis(tasks: readonly Task[], records: readonly Task[], today: string, zone: string | undefined, stacked: boolean) {
  const initial = useMemo(() => planRange(tasks, records, today, zone), [tasks, records, today, zone])
  const [chosen, setChosen] = useState<PlanRange | null>(null)
  const zoom = useTimelineZoom()
  const { resolved } = useDateTimeFormat()
  const range = useMemo(() => chosen ?? (zoom === 'fit' ? initial : {
    from: initial.from < addDaysISO(today, -28) ? initial.from : addDaysISO(today, -28),
    to: initial.to > addDaysISO(today, 84) ? initial.to : addDaysISO(today, 84),
  }), [chosen, initial, zoom, today])
  const scroller = useRef<HTMLDivElement>(null)
  const [view, setView] = useState({ left: 0, width: 900 })
  const pending = useRef<number | null>(null)
  const days = daysBetweenISO(range.from, range.to) + 1
  const available = Math.max(1, view.width - (stacked ? 0 : 256))
  const px = zoom === 'fit' ? available / days : PX_PER_DAY[zoom]
  useLayoutEffect(() => {
    const el = scroller.current
    if (!el) return
    const measure = () => setView({ left: el.scrollLeft, width: el.clientWidth || 900 })
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    const el = scroller.current
    if (!el) return
    if (pending.current !== null) { el.scrollLeft = pending.current; pending.current = null }
    else el.scrollLeft = zoom === 'fit' ? 0 : Math.max(0, daysBetweenISO(range.from, today) * px - available / 3)
    setView({ left: el.scrollLeft, width: el.clientWidth || 900 })
  }, [range.from, range.to, px, available, today, zoom])
  const extend = () => {
    const el = scroller.current
    if (!el) return
    setView({ left: el.scrollLeft, width: el.clientWidth || 900 })
    if (zoom === 'fit' || el.scrollWidth <= el.clientWidth + 1) return
    if (el.scrollLeft < 48 && range.from > '0002-01-01') {
      pending.current = el.scrollLeft + 90 * px
      setChosen({ from: addDaysISO(range.from, -90), to: range.to })
    } else if (el.scrollWidth - el.clientWidth - el.scrollLeft < 48 && range.to < '9998-01-01') {
      pending.current = el.scrollLeft
      setChosen({ from: range.from, to: addDaysISO(range.to, 90) })
    }
  }
  const jump = (date: string) => {
    if (zoom === 'fit') setTimelineZoom('week')
    const next = { from: date < range.from ? addDaysISO(date, -28) : range.from, to: date > range.to ? addDaysISO(date, 84) : range.to }
    const scale = zoom === 'fit' ? PX_PER_DAY.week : px
    const left = Math.max(0, daysBetweenISO(next.from, date) * scale - available / 3)
    pending.current = left
    if (zoom === 'fit' || next.from !== range.from || next.to !== range.to) setChosen(next)
    else if (scroller.current) { scroller.current.scrollLeft = left; pending.current = null }
  }
  const move = (delta: number) => {
    if (zoom === 'fit') { jump(addDaysISO(today, delta)); return }
    const el = scroller.current
    if (!el) return
    const left = el.scrollLeft + delta * px
    if (left < 0) {
      pending.current = left + 90 * px
      setChosen({ from: addDaysISO(range.from, -90), to: range.to })
    } else if (left + available > days * px) {
      pending.current = left
      setChosen({ from: range.from, to: addDaysISO(range.to, 90) })
    } else { el.scrollLeft = left; setView({ left, width: el.clientWidth || 900 }) }
  }
  const fit = () => { setChosen(null); setTimelineZoom('fit') }
  const select = (next: PlanRange) => { setChosen(next); setTimelineZoom('fit') }
  // Paint only visible columns at detailed scales; fit uses a sparse labelled axis.
  const first = zoom === 'fit' || days <= 1000 ? 0 : Math.max(0, Math.floor(view.left / px) - 14)
  const last = zoom === 'fit' || days <= 1000 ? days - 1 : Math.min(days - 1, first + Math.ceil(view.width / px) + 28)
  const step = zoom === 'fit' ? Math.max(1, Math.ceil(72 / px)) : zoom === 'week' ? 7 : 1
  const columns = []
  const [y, m, d] = range.from.split('-').map(Number)
  const weekOffset = zoom === 'week' ? (new Date(y, m - 1, d).getDay() - resolved.weekStart + 7) % 7 : 0
  for (let day = Math.floor((first + weekOffset) / step) * step - weekOffset; day <= last; day += step) columns.push(addDaysISO(range.from, day))
  const dropDays = []
  if (zoom !== 'fit') for (let day = first; day <= last; day++) dropDays.push(addDaysISO(range.from, day))
  return { range, px, days, columns, step, dropDays, scroller, zoom, extend, jump, move, fit, select }
}
