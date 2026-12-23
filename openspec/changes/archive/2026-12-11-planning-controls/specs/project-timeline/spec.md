## ADDED Requirements

### Requirement: All projects timeline
The global Calendar SHALL offer a directly accessible All projects timeline button. Its timeline SHALL group non-archived accessible projects of the current workspace, including completed tasks and projected recurring occurrences, using the project timeline range and detail controls. It SHALL read local data, work offline and update after sync without generating future task records.

#### Scenario: Compare projects
- **WHEN** the user opens All projects timeline from Calendar on desktop or phone
- **THEN** tasks of all active accessible projects share one time axis, grouped by project, with completed history and future recurring plans

#### Scenario: Read-only project
- **WHEN** the combined timeline includes a project the user can only view
- **THEN** its tasks can be inspected but cannot be rescheduled or skipped

### Requirement: Direct project layout navigation
A project SHALL expose List, Board, Timeline and Calendar as directly selectable buttons in every layout on desktop and phone. The current layout SHALL be indicated accessibly and changes SHALL keep the project and existing device-local layout persistence.

#### Scenario: One click per layout
- **WHEN** a user clicks any project layout button, including while Calendar is open
- **THEN** that layout opens immediately without first opening a menu
