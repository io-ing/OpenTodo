## Purpose
Let people inspect the dated history and future arrangements of recurring work without confusing those occurrences with structural subtasks.

## ADDED Requirements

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
