import { useMemo } from 'react'
import { t } from '../../lib/i18n'
import { laterBySection, laterOpenKey, tasksFoldedKey } from '../../lib/listGroups'
import { setSectionCollapsed } from '../../lib/sections'
import { flattenTree } from '../../lib/tree'
import { Button, Icon, Menu, MenuItem } from '../../ui'
import { act } from '../actionError'
import type { useListModel } from './useListModel'

export function ProjectDepth({ model }: { model: ReturnType<typeof useListModel> }) {
  const { projectId, tree, laterTasks, buckets, groups, updateCollapsed } = model
  // Count from the full forest, including branches currently hidden by a folded section.
  const { branches, levels, later } = useMemo(() => {
    const later = laterBySection(laterTasks, buckets ?? [])
    const branches = new Map<string, number>()
    let levels = 0
    const nodes = [...(tree?.nodes.values() ?? [])]
    for (const roots of later?.values() ?? []) nodes.push(...flattenTree(roots))
    for (const node of nodes) {
      levels = Math.max(levels, node.depth + 1)
      if (node.children.length) branches.set(node.id, node.depth + 1)
    }
    return { branches, levels, later }
  }, [tree, laterTasks, buckets])
  const sections = model.timeline ? [] : groups.filter(g => g.section !== undefined).map(g => g.section?.id ?? '')
  if (!projectId || (!sections.length && levels < 2)) return null

  const expand = (level: number) => {
    if (sections.length) act(setSectionCollapsed(projectId, sections, level === 0))
    if (level === 0) return
    const changes = new Map<string, boolean>([[tasksFoldedKey(projectId), false]])
    for (const [id, depth] of branches) changes.set(id, depth >= level)
    // Unlike task keys, a Later key is stored when open.
    for (const key of later?.keys() ?? []) changes.set(laterOpenKey(projectId, key), true)
    updateCollapsed(changes)
  }
  const folded = groups.some(g => g.sectionCollapsed || (g.openKey && g.folded))
    || Array.from(branches.keys()).some(id => model.collapsed.has(id))
  const action = folded ? t('Expand all') : t('Collapse all')
  return (
    <div className="inline-flex items-center">
      <Button variant="ghost" size="sm" icon="layers" className="touch-target min-w-10" aria-label={action} title={action}
        onClick={() => expand(folded ? Infinity : sections.length ? 0 : 1)}>
        <span className="hidden sm:inline">{action}</span>
      </Button>
      <Menu kind="menu" label={t('Expand to level')} trigger={<Icon name="chevron-down" size="sm" />}
        triggerClassName="ui-btn ui-btn--ghost ui-btn--sm touch-target min-w-10">
        {sections.length > 0 && <MenuItem label={t('Sections only')} onSelect={() => expand(0)} />}
        {Array.from({ length: levels }, (_, i) => (
          <MenuItem key={i} label={t('Level {n}', { n: i + 1 })} onSelect={() => expand(i + 1)} />
        ))}
        <MenuItem label={t('Expand all')} onSelect={() => expand(Infinity)} />
      </Menu>
    </div>
  )
}
