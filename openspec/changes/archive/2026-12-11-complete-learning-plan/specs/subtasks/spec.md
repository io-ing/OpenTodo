## ADDED Requirements

### Requirement: Structural children and project completion
Occurrence records SHALL not appear in structural child lists or their progress. In a non-reusable project's list with Show completed enabled, completed ordinary tasks SHALL remain in their tree and sibling order with struck-through titles, instead of a separate Completed group. This view SHALL derive locally, work offline and update on sync without rewriting stored parent links.

#### Scenario: Six arrangements and twelve records
- **WHEN** a parent has six structural children and twelve occurrence records inherited from a repeating child
- **THEN** its child list and progress count only the six structural children

#### Scenario: Completed child
- **WHEN** Show completed is enabled and the second child is complete
- **THEN** it stays under its parent between the first and third children with its title struck through
