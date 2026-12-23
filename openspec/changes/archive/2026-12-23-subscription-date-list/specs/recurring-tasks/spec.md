## ADDED Requirements

### Requirement: Renewal schedule in subscription presets
The monthly, quarterly and half-yearly editors SHALL show the current execution date and projected dates through the inclusive end, respecting exceptions. They SHALL show a total for complete previews and offer further dates for open-ended or paginated previews.

#### Scenario: End before the monthly billing day
- **WHEN** a monthly task starts on 2026-12-25 and ends on 2027-11-23
- **THEN** the preview shows eleven dates from 2026-12-25 through 2027-10-25

#### Scenario: Unbounded dates
- **WHEN** a user requests more dates without an end
- **THEN** the preview grows without writing to the task
