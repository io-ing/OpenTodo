## ADDED Requirements

### Requirement: Stable date editor layout
The project schedule SHALL keep its frame and date field controls at a stable position when switching from range to deadline and selecting a date. A short screen SHALL allow scrolling within the editor while keeping its field controls reachable.

#### Scenario: Set only a deadline
- **WHEN** a user opens a project's schedule, chooses Deadline and picks a calendar day
- **THEN** the deadline is saved without setting Start or changing Do on, and the editor stays on the same side of the screen without scrolling the field buttons out of view
