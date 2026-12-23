# Design

## Context
See proposal.md. The existing axis is anchor minus 28 through plus 84 days. useListModel removes completed tasks before tree construction. Occurrence records inherit parent_id; useSubtasks and progressMap currently count them. occurrencesInRange has a 31-projection guard.

## Goals / Non-Goals
Keep the established local engine, op schema, native bridge and calendar occurrence actions. No database migration, backend changes, or dependency scheduling.

## Decisions
- A shared pure learning-plan model derives schedule entries and complete ranges from local tasks; pass an explicit range-sized projection limit to the existing occurrence calculator to cover a requested range without changing other calendar consumers.
- Historical dates come from stored occurrence/task dates; never invent missing history. Completion-relative dates remain estimated. Records win over projections.
- Project tree selection includes ordinary completed rows only when requested (always for the timeline), and keeps occurrence records in the separate recurring schedule. The timeline renders one lane per series with separate occurrence buttons.
- Fit is the initial scale, days/weeks remain available. A range dialog and Fit live on the existing axis controls, keeping two chrome rows, no new navigation destination or shortcut. Continuous scrolling extends the range while preserving the visible date.
- A lazy Recurring schedule section on desktop task panels and desktop/phone task pages uses the shared model, date controls and series filter, with paged results. No nested vertical scroller. Existing mutation helpers handle move, skip and undo.
- No dependencies: no material container or steady-state memory increase. Detailed rendering is bounded to a moving visible date window; overview remains a compact derived view.

## Risks / Trade-offs
- Very long plans: render only visible time columns, paginate the schedule, and calculate all occurrences in the selected range using a range-sized projection limit rather than the calendar’s default 31 limit.
- Dense overview: allow zoom and selection; original task titles remain readable beside/above their lanes.
- Older contradictory specs for Completed grouping and open-only timeline: this change intentionally supersedes those rules for ordinary project lists and timeline, preserving reusable list and board behavior.

## Migration Plan
Run frontend tests/build and make check, inspect 1280/390 light/dark screenshots, then stop only the existing OpenTodo container briefly for a consistent data backup. Build a tagged custom image, replace its image reference with compose, verify health and the served assets. Retain the original image, compose and backup for rollback. No user task writes are performed for production testing.

On phones the timeline axis places its date labels below its controls, so neither covers the other. Dense occurrence marks keep their true scale; zooming or the dated schedule provides larger targets.
