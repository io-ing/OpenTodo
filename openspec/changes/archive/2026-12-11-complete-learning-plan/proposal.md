# Complete learning plans

## Why

A learning plan loses its completed work in the project timeline, stops at a fixed 16-week window, and shows only the next occurrence of a repeating task. Occurrence records also inherit the series' parent, mixing training history into the parent's real subtasks.

## What Changes

- Fit the complete dated plan on first opening, with zoom, a date-range picker and continuous horizontal range extension. Finite series reach their end; unbounded series initially reach one year ahead.
- Include completed tasks at their planned dates; one repeating task row carries history, current and future occurrences. Single-occurrence moves and skips reuse existing operations and Undo.
- Keep completed ordinary subtasks in their project tree when Show completed is enabled. Exclude occurrence records from structural subtask lists and progress.
- Add a collapsible Recurring schedule to task details, with a date range, series filter and dated history and future occurrences.
- Advances the existing phone-timeline and series-occurrences work; no new roadmap milestone. Out of scope: native screens, dependency scheduling, billing, new sync fields, API changes, and reconstructing history that was never recorded.

## Capabilities

### New Capabilities
- `recurring-schedule`: inspect recorded and projected occurrences separately from structural subtasks.

### Modified Capabilities
- `project-timeline`: whole-plan ranges, completed bars and repeating series lanes.
- `subtasks`: structural children exclude occurrence records; completed project children remain nested.

## Impact

Web display and local selectors only, existing occurrence actions, translations, docs and tests. No dependency, migration, mandatory environment variable or op format change. Build and deploy the modified server to the user's existing container after verification and backup.
