## Why
The combined timeline currently takes two clicks from the sidebar. The footer's generic calendar label hides that it opens today's Day view. Users need a discoverable filter for tasks with no scheduling dates at all.

## What Changes
- Add Timeline immediately after Calendar in the default primary sidebar order, including the phone drawer, with independent active state.
- Name the footer schedule Today's schedule and its destination Open today's day view.
- Offer No dates in Views, opening the existing compound filter `no date & no start & no deadline`, with normal saved-view controls.
- Raise this personal fork's primary sidebar budget from six to seven for the explicitly requested direct entry.
- Build, verify and deploy with backup, preserving existing learning-plan and planning-controls changes.

## Capabilities
### New Capabilities
None.
### Modified Capabilities
- `app-shell`: direct timeline navigation and explicit footer schedule wording.
- `custom-views`: a ready-to-use filter for tasks without scheduling dates.

## Impact
Web/PWA, translations, docs and UI budgets only. No dependencies, API changes, mandatory environment variables or op schema changes. Existing filter syntax and stored views remain compatible. This extends ROADMAP.md's shipped calendar, timeline and custom-view capabilities; no unrelated roadmap item is advanced. Native app rebuilding and automatic task date changes are out of scope.
