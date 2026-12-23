## Context
On blur, the text field is no longer focused when the write starts. Named task snapshots can then cover the date editor.

## Goals / Non-Goals
Keep the panel clickable and visually stable. Retain transitions elsewhere.

## Decisions
Guard the list transition using the mounted scheduler, independent of focus. Keep the three date inputs first and show the empty Start hint once.

## Risks / Trade-offs
Rescheduling from a tabbed panel applies immediately. Test the existing transition path after closing.
