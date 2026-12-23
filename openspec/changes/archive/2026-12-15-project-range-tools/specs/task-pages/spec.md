## ADDED Requirements

### Requirement: Fast range planning
The editor SHALL offer this and next week, month, quarter and year, editable endpoints, year and month navigation and two-day picking. These choices SHALL use the same local dates offline and sync existing fields.

#### Scenario: Choose next year
- **WHEN** next year is selected in 2026
- **THEN** the proposed dates run from 2027-01-01 through 2027-12-31

### Requirement: Shared date windows
Users SHALL preview a common window for selected tasks or copy the parent window to open direct subtasks. Applying SHALL support undo offline, sync via normal operations, preserve execution, skip conflicts and unauthorized changes and never link subsequent edits.

#### Scenario: Copy a plan
- **WHEN** the user confirms a parent window
- **THEN** eligible direct children receive independent date values and deeper tasks stay unchanged
