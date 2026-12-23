## MODIFIED Requirements

### Requirement: Completing a parent
Completing or reopening a task SHALL change only that task's completion state, independently of its ancestors and descendants, including offline, bulk selection, automation, agent tools, CLI and public pages. Only explicitly selected bulk targets SHALL change. Operations SHALL converge per field. The former completion-link preference SHALL no longer enable cascading completion. Recurring series SHALL retain their own advancement and occurrence records. Existing completion history SHALL not be rewritten. Undo SHALL restore only states changed by the action. Completing the last open subtask SHALL leave the parent open and may offer an explicit completion action.

#### Scenario: Complete the parent
- **WHEN** the user completes a parent with open and completed children
- **THEN** only the parent gains a completion time; every child keeps its previous state

#### Scenario: Reopen the parent
- **WHEN** the user reopens a completed parent
- **THEN** only the parent reopens

#### Scenario: An assistant completes a parent
- **WHEN** an assistant or automation completes a parent
- **THEN** its descendants remain unchanged

#### Scenario: Undo either way
- **WHEN** the user completes a parent offline and undoes it
- **THEN** only the parent's completion changes, and sync preserves each child's independent state

#### Scenario: Concurrent complete and add
- **WHEN** one device completes a parent while another adds a child
- **THEN** the parent is completed and the child remains open after sync

#### Scenario: Last subtask completed
- **WHEN** the user completes the last open child
- **THEN** the parent remains open until explicitly completed

#### Scenario: Keep open subtasks
- **WHEN** a legacy preference is empty, unknown or set to keep and the user completes a parent
- **THEN** its open children stay open in every case

#### Scenario: Choice offline
- **WHEN** the device is offline and the user completes a parent
- **THEN** only the parent completes immediately, without a preference change or confirmation
