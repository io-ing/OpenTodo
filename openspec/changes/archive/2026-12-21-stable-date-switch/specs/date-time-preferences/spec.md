## ADDED Requirements

### Requirement: Stable task date field during save
Task date controls SHALL display the submitted date or an empty field while the local write is pending, including during tab switches. A failed write SHALL restore the saved value and report the error. Offline operations and sync convergence SHALL use existing date edits.

#### Scenario: Clearing Do on before switching to Start
- **WHEN** a user deletes the execution date and presses the Start tab
- **THEN** the previous date never reappears during the switch and Start keeps its own value
