## ADDED Requirements

### Requirement: Browse date picker months by wheel
The shared date picker SHALL navigate months on vertical wheel motion over its calendar, preserving selection, outside scrolling and modified zoom gestures. Chinese users SHALL see mainland holiday and make-up workday markers with accessible names.

#### Scenario: Browse across New Year
- **WHEN** the user wheels down from December 2026
- **THEN** January 2027 appears without committing a date and the Chinese picker labels January 1 as a holiday and January 31 as a workday

#### Scenario: Trackpad inertia
- **WHEN** a vertical swipe produces a stream of small deltas
- **THEN** a single gesture advances one month and reversing direction allows returning
