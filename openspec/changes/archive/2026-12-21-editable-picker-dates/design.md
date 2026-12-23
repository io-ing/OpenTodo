## Context
The display string can omit the year and include a localized weekday.

## Goals / Non-Goals
Make existing start, execution and deadline values editable. Preserve ordinary date and time shortcuts.

## Decisions
Render the numeric value when focused and keep only actual edits in a draft. Use the selected year for Chinese month and day edits. Validate calendar dates before saving.

## Risks / Trade-offs
An edited weekday suffix can be stale. Treat it as display text and preview the computed weekday.
