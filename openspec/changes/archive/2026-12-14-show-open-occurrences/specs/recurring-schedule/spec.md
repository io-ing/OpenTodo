## ADDED Requirements

### Requirement: Outstanding occurrences in project views
Ordinary project lists and boards SHALL include open, unskipped recorded occurrences alongside the series under normal project filters. Completed and skipped records SHALL stay in Recurring schedule, even with Show completed on. Visibility SHALL derive from local data offline and converge after sync without changing parent links or duplicating timeline entries.

#### Scenario: Outstanding renewal
- **WHEN** an earlier renewal remains open and the series has advanced
- **THEN** both the list and board show the renewal and the series with either completion setting

#### Scenario: Renewal resolved
- **WHEN** that record is completed or skipped
- **THEN** it leaves both layouts while ordinary completed tasks still follow Show completed
