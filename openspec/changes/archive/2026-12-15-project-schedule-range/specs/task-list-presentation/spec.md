## ADDED Requirements

### Requirement: Project scheduling range
The project schedule editor SHALL expose independent start, execution and deadline controls, repeat, reminders and estimate. Two calendar picks SHALL set the start and deadline together without changing execution, using existing offline operations and field-level sync. Project rows SHALL display the interval when both endpoints exist.

#### Scenario: Set a window
- **WHEN** two valid days are chosen
- **THEN** a single undoable edit sets both endpoints and preserves any execution time

#### Scenario: Cancel a range
- **WHEN** the editor closes after one pick
- **THEN** no date changes
