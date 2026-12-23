## ADDED Requirements

### Requirement: Project list depth
Project lists grouped by section SHALL inset rows beneath section headers on phones and desktops. A depth menu SHALL offer sections only when sections exist, each available task level starting with root tasks at one, and full expansion. Choices SHALL update this project's local disclosure state offline, survive reopening, allow manual toggles, and leave task data and other projects unchanged. Synced task edits SHALL use the same tree rules.

#### Scenario: Review the outline
- **WHEN** the user chooses sections only and then level one
- **THEN** first only section headers appear and then root tasks appear without their descendants

#### Scenario: Inspect nested tasks
- **WHEN** the user switches from level two to full expansion
- **THEN** deeper descendants become visible and any branch can still be collapsed independently
