## Context
PanelHost already reads task data, restores focus and renders the task editor. Existing rules understand month intervals and until dates.

## Goals / Non-Goals
Retain scroll and route, allow opening child tasks and expose the current renewal anchor. Do not infer billing dates from titles.

## Decisions
Register the dialog preference while the host is mounted. Use a centered dialog or phone sheet and retain explicit page navigation. Save the execution date and rule in a single undoable edit, preserving times and using the existing recurrence engine. Keep advanced schedules in Custom.

## Risks / Trade-offs
Verify nested pickers, Escape order, permissions, date boundaries, existing end dates, exceptions and undo.
