// Project lists plan a window. Other lists keep the quick execution picker.
import type { RefObject } from 'react'
import type { Task } from '../../lib/types'
import { t } from '../../lib/i18n'
import { useRoute } from '../router'
import { ProjectSchedule } from '../task-detail/ProjectSchedule'
import { FacetEditor } from '../task-detail/FacetEditor'
import { WhenControl } from '../task-detail/WhenControl'

export default function RowSchedule({ task, anchor, onClose }: { task: Task; anchor: RefObject<HTMLButtonElement | null>; onClose: () => void }) {
  const project = useRoute().view === 'project'
  return (
    <FacetEditor stable={project} anchor={anchor} icon="calendar-days" title={project ? t('Schedule') : t('Do on')} onClose={onClose} width="sm:w-[28rem]">
      {project ? <ProjectSchedule task={task} /> : <WhenControl task={task} segment="due" />}
    </FacetEditor>
  )
}
