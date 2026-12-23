## Context
Start and deadline are independent of do-on dates. Grouped lists may hide deferred children.

## Goals / Non-Goals
Plan a period quickly, including a year. No permanent inheritance or migration.

## Decisions
Share the range picker across scheduling and selection. Preview eligible tasks and previous dates before applying one undoable batch, checking write access again. Only open immediate children are copied to.

## Risks / Trade-offs
Preserve existing execution times. Exclude conflicts, inaccessible tasks and history. Keep long date tools out of first load.
