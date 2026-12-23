## ADDED Requirements

### Requirement: Editing a selected picker date
The web picker SHALL show an editable numeric date including its year on focus and keep the localized weekday label at rest. It SHALL accept Chinese month and day edits with an optional year and weekday, preserving the selected year when omitted. Focus alone SHALL never write. Valid edits SHALL use existing offline operations and converge by normal sync.

#### Scenario: Edit a past day
- **WHEN** a user changes November 2, 2026 to November 3 in December 2026, even with the previous Chinese weekday suffix
- **THEN** the picker saves November 3, 2026 and displays its correct weekday

#### Scenario: Reject impossible dates
- **WHEN** a user enters February 29 in 2027
- **THEN** the picker reports the error and preserves the saved date
