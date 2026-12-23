## MODIFIED Requirements

### Requirement: Day and Week calendar views
The client SHALL provide Day and Week views as one Calendar destination, reachable by `g d` and `g w` and from the sidebar (Month on entry; explicit Day and Week links retain their mode), using the page header (the range as title, with Today, previous, next and a Day/Week control as actions) and showing a 15-minute grid from a configurable start to end hour (default 06:00 to 22:00, scrollable beyond). The grid SHALL be the content column's own scroller. The views SHALL render from the local store and work offline.

#### Scenario: Open the week offline
- **WHEN** the device is offline and the user presses `g w`
- **THEN** the current week renders with every timed task as a block and date-only tasks in each day's lane


#### Scenario: Return to Calendar
- **WHEN** the user opens Calendar after using Day
- **THEN** Month opens, including offline, while an explicit Day address still opens Day
