## Context
Start, do-on and deadline are separate fields. The timeline can use any of them.

## Goals / Non-Goals
Schedule directly from the list. Preserve non-project quick scheduling and existing task semantics.

## Decisions
Stage the first date locally, then write start and deadline in one undoable edit. Keep execution independent. Use the shared date grid and fact model.

## Risks / Trade-offs
Reject a start after execution. Keep read-only details sparse and avoid hidden writes on dismissal.
