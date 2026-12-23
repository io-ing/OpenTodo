import { Suspense } from 'react'
import { lazy } from '../../lib/lazy'
import type { Task } from '../../lib/types'

const Schedule = lazy(() => import('./RecurringSchedule'))

export function RecurringScheduleSlot(props: { task: Task; readOnly: boolean }) {
  return <Suspense fallback={null}><Schedule key={props.task.id} {...props} /></Suspense>
}
