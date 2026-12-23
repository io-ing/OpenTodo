import { useMemo, useState } from 'react'
import { useLiveTasks } from '../lib/liveTasks'
import { useMembershipMapOrLoading, useProjectsLoaded, useTaskRowsOfProjects, NO_TASK_ROWS } from '../lib/localData'
import { canEditTask } from '../lib/sharing'
import { buildTree, flattenTree } from '../lib/tree'
import { t } from '../lib/i18n'
import { Button, PageBody, PageHeader, Skeleton } from '../ui'
import { useCollapsedRows } from './task-list/collapsedRows'
import { TimelineView } from './TimelineView'
import { useToday, useViewerZone } from './useViews'
import { setPanelTaskId } from './panel'
import { navigate } from './router'

/** A shared axis for the current workspace, computed entirely from the local snapshot. */
export default function AllProjectsTimeline() {
  const ready = useLiveTasks()
  const projects = useProjectsLoaded()
  const ids = useMemo(() => (projects ?? []).filter((p) => !p.archived).map((p) => p.id), [projects])
  const tasks = useTaskRowsOfProjects(ids)
  const memberships = useMembershipMapOrLoading()
  const today = useToday(), zone = useViewerZone()
  const [selected, setSelected] = useState<string | null>(null)
  const byId = useMemo(() => new Map(tasks.filter((task) => !task.deleted_at).map((task) => [task.id, task])), [tasks])
  const { collapsed, toggleCollapsed } = useCollapsedRows(true)
  const forest = useMemo(() => {
    const grouped = new Map<string, NonNullable<typeof tasks>>()
    for (const task of tasks ?? []) {
      if (task.deleted_at || !task.project_id || task.series_id) continue
      const rows = grouped.get(task.project_id) ?? []
      rows.push(task)
      grouped.set(task.project_id, rows)
    }
    return (projects ?? []).filter((p) => !p.archived).map((p) => ({
      key: p.id, heading: p.name,
      tree: buildTree(grouped.get(p.id) ?? []),
    })).filter((g) => g.tree.roots.length)
  }, [tasks, projects])
  const axisTasks = useMemo(() => forest.flatMap(g => [...g.tree.nodes.values()].map(n => n.item)), [forest])
  const groups = useMemo(() => forest.map(({ key, heading, tree }) => ({
    key, heading,
    rows: flattenTree(tree.roots, id => collapsed.has(id)).map(n => ({
      task: n.item, depth: n.depth, hasChildren: n.children.length > 0, collapsed: collapsed.has(n.id),
    })),
  })), [forest, collapsed])
  return <PageBody width="full" data-all-projects-timeline-view>
    <PageHeader title={t('All projects timeline')} help="project-timeline" actions={
      <Button variant="ghost" size="sm" icon="calendar-days" onClick={() => navigate({ view: 'month' })}>{t('Calendar')}</Button>
    } />
    {!ready || !projects || (ids.length > 0 && tasks === NO_TASK_ROWS) ? <Skeleton shape="row" count={4} /> : groups.length ?
      <TimelineView axisTasks={axisTasks} onFold={toggleCollapsed} keepUndatedInGroup groups={groups} today={today} zone={zone} editable={(task) => !!memberships && canEditTask(task, memberships)} selectedId={selected}
        onSelect={setSelected} onOpen={setPanelTaskId} byId={byId} /> : <p className="text-muted">{t('No tasks yet.')}</p>}
  </PageBody>
}
