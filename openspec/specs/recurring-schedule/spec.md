# recurring-schedule Specification

## Purpose
Let people inspect the dated history and future arrangements of recurring work without confusing those occurrences with structural subtasks.

## Requirements

### Requirement: Separate schedule
Task details SHALL offer a collapsible Recurring schedule for the task's own series and repeating descendants, separate from Subtasks. It SHALL support a date range and series filter, list recorded and projected occurrences with their states, and allow opening each occurrence. Rendering SHALL be offline, derived from local data and refreshed after sync; preview alone SHALL never create tasks.

#### Scenario: Parent schedule
- **WHEN** a learning plan contains a weekly training child
- **THEN** its schedule lists that child's history and future dates in the chosen range and the child's own page offers its schedule too

### Requirement: Honest projections
A completion-relative series SHALL label future dates as estimated and offer inspection only. Deleted records SHALL not appear, skipped occurrences SHALL differ from completed ones, and exceptions SHALL not be duplicated. A schedule SHALL paginate long results without silently omitting the rest of the range.

#### Scenario: After completion
- **WHEN** training repeats seven days after completion
- **THEN** future dates are marked estimated and cannot be edited as fixed appointments

### Requirement: Outstanding occurrences in project views
Ordinary project lists and boards SHALL include open, unskipped recorded occurrences alongside the series under normal project filters. Completed and skipped records SHALL stay in Recurring schedule, even with Show completed on. Visibility SHALL derive from local data offline and converge after sync without changing parent links or duplicating timeline entries.

#### Scenario: Outstanding renewal
- **WHEN** an earlier renewal remains open and the series has advanced
- **THEN** both the list and board show the renewal and the series with either completion setting

#### Scenario: Renewal resolved
- **WHEN** that record is completed or skipped
- **THEN** it leaves both layouts while ordinary completed tasks still follow Show completed
