## ADDED Requirements

### Requirement: Stable task date editing
Date editors SHALL present the requested field from their first render. Selection SHALL keep the grid stable and show the chosen range without reverting to stale values while saving. Existing offline writes, undo and field-level sync SHALL remain unchanged.

#### Scenario: Reopen after a tab switch
- **WHEN** the deadline editor closes and the user opens the start editor
- **THEN** the start editor appears immediately

#### Scenario: Complete a range
- **WHEN** a valid second date is picked
- **THEN** the new range stays visible while the local task refreshes
