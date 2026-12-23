# Proposal

## Why
The calendar opens at the wrong scale for long-term planning, project layouts need two clicks, and completing a parent unexpectedly changes its children. The user needs a month-first entry and a combined project timeline.

## What Changes
- Open the global Calendar destination in Month, including devices that previously opened Day. Explicit dated calendar links keep their chosen mode.
- Add an All projects timeline button to the global calendar, grouping accessible projects in the current workspace and retaining completed and repeating plans.
- Complete and reopen tasks independently, across web and server completion paths. Preserve existing completion history and recurring-series advancement.
- Show List, Board, Timeline and Calendar as directly selectable project navigation.

## Capabilities
### New Capabilities
None.
### Modified Capabilities
- `time-blocking`: month-first Calendar destination.
- `project-timeline`: combined project timeline and direct project layout navigation.
- `subtasks`: independent completion states.

## Impact
React navigation and timeline composition; client and server completion planning; regression and browser tests; docs and a changelog fragment. No dependency, environment, op format or database migration. Advances existing timeline and calendar usability; no new ROADMAP item. Out of scope: repairing historical accidental completions, changing recurrence rules, adding native platform UI. Back up and deploy the embedded web app and Go server on the existing instance.
