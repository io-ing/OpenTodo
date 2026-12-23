// The legacy cascade preference remains in the op schema for compatibility only.
import { cardCopy } from '../lib/settingsCopy'
import { t } from '../lib/i18n'
import { SettingsSection } from '../ui'

export function TasksSection() {
  return <SettingsSection {...cardCopy('tasks')} testId="tasks-settings">
    <p className="text-body text-muted">{t('Parent tasks and subtasks complete independently.')}</p>
  </SettingsSection>
}
