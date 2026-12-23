## Context
Only the yearly picker includes the current execution date and the full term.
## Goals / Non-Goals
Show the full upcoming subscription schedule without changing reminder or recurrence semantics.
## Decisions
Use the shared occurrence walker and a compact date grid. Include the anchor. Keep an incremental preview for indefinite or unusually long lists.
## Risks / Trade-offs
Never label truncated results as complete. Exclude past records and exception dates using existing series logic.
