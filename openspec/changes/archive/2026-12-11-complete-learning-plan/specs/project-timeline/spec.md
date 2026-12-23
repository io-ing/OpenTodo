## MODIFIED Requirements

### Requirement: Timeline layout of a project
Every project SHALL offer a timeline layout beside list and board: one row per structural task, completed tasks included in list order, grouped under its sections with subtasks indented, a horizontal axis of days or weeks with a today line, sticky row labels, horizontal scrolling and `[`, `]` and `t` to move the visible range. With a mouse from 768 px, rows SHALL have the list's comfortable height with titles at body size; narrower screens and touch screens follow "Timeline on narrow screens". Section and "Unscheduled" headings SHALL be drawn as the list's group bars (sentence case, the name and the number of rows). The today line SHALL use the accent colour, with a "Today" mark on the axis above it, and a week column SHALL be labelled with its date range. It SHALL render from local data, work offline, and update live as local or synced changes arrive.

#### Scenario: Open the timeline offline
- **WHEN** the device is offline and the user switches a project to its timeline
- **THEN** every structural task of the project is listed in list order with its bar, and completing one on this device marks its row completed at once

#### Scenario: Remote change updates a bar
- **WHEN** another device moves a task's deadline and this device syncs
- **THEN** the bar's end moves without a reload

#### Scenario: Zoom
- **WHEN** the user switches the axis from days to weeks
- **THEN** each column is a week starting on the user's first day of the week, labelled with its range such as "20–26 Oct", and bars keep their dates

#### Scenario: Today mark
- **WHEN** the timeline shows a range that contains today
- **THEN** an accent line runs down today's column and the axis shows "Today" above it

#### Scenario: Sections as group bars
- **WHEN** a project's timeline has a "Kitchen" section with 4 dated tasks
- **THEN** the rows sit under a group bar reading "Kitchen" and "4", in sentence case

## ADDED Requirements

### Requirement: Whole plan navigation
The timeline SHALL initially fit its dated tasks, recorded history and finite recurring plans. An unbounded series SHALL initially extend one year ahead. Users SHALL be able to zoom, choose a range and continue scrolling beyond its edges. These derived views SHALL work offline and update after sync without writes.

#### Scenario: A year of weekly training
- **WHEN** a project includes a year of weekly training and completed work from last year
- **THEN** its overview includes the history and every planned week, with no silent 31-occurrence truncation

### Requirement: Repeating lanes and completed bars
A repeating task SHALL occupy one lane containing its recorded, current and projected occurrences. Completed bars SHALL use planned dates and a completed style, never a late style. Selecting an occurrence SHALL reveal its planned and actual completion dates. Calendar-based future occurrences SHALL offer single-occurrence move and skip through existing offline operations and Undo; synced edits SHALL converge as in the calendar.

#### Scenario: Late completion
- **WHEN** Monday's training was completed on Wednesday
- **THEN** its completed block stays on Monday and its details show Wednesday's completion

#### Scenario: Single occurrence move
- **WHEN** one future training is moved to Friday
- **THEN** only that occurrence changes, without duplicating its original projection, and Undo restores it
