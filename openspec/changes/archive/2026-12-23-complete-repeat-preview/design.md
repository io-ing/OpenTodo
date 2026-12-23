## Context
A custom weekday list passes through RecurrenceField while subscriptions have their own display.
## Goals / Non-Goals
Provide a consistent calendar preview and retain historical records in the schedule. Keep completion-dependent dates distinct from fixed dates.
## Decisions
Share the occurrence walker with subscriptions. Include the current occurrence, honor count, end, exceptions and series boundaries. Render weekday names for general rules. Limit the first page of long schedules and offer more.
## Risks / Trade-offs
Do not claim a total for truncated lists. An overdue current task remains visible.
