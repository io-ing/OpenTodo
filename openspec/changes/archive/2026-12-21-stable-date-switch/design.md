## Context
Blur commits before the next tab opens. Live task props can lag behind that commit.

## Goals / Non-Goals
Avoid rendering the old date during a local save. Keep existing undo, validation and keyboard behavior.

## Decisions
Hold the pending date in the task picker until the live value changes. On rejection restore the saved value and report the error.

## Risks / Trade-offs
Reset pending state on task changes. A stale error must not replace a newer choice.
