## ADDED Requirements

### Requirement: Tasks without scheduling dates
Views SHALL offer No dates, opening `no date & no start & no deadline` with the normal editable filter and Save controls. It SHALL match tasks with none of those three scheduling fields, excluding Someday. Results SHALL use local data, work offline, refresh after local or synced changes, and follow existing completion, deletion and archived-project filters. Saving SHALL use existing view operations and convergence rules.

#### Scenario: A date in any field
- **WHEN** tasks have respectively no dates, only a due date, only a start date, only a deadline, or Someday
- **THEN** only the task with no dates matches No dates

#### Scenario: Live offline results
- **WHEN** the user opens No dates offline and gives a matching task a deadline
- **THEN** it leaves the results immediately and the saved filter behaves identically on another device after sync

#### Scenario: Save a reusable view
- **WHEN** the user selects No dates in Views and saves the result as a view
- **THEN** the saved view retains all three absence conditions and can be pinned like any other saved view

#### Scenario: Reload the preset
- **WHEN** the user reloads the No dates address or returns to it with Back, online or offline
- **THEN** all three absence conditions remain active and tasks with any scheduling date remain excluded
