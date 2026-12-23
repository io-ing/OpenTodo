# Design

## Context
Calendar already enters Month; the combined timeline has its own lazy route. Sidebar destination ordering is synced as text. The footer explicitly navigates to Day but has a generic label. Filter evaluation already implements no date, no start and no deadline.

## Goals / Non-Goals
Make the three existing capabilities directly discoverable. No task mutations, new query grammar, new routes, API changes or native builds.

## Decisions
- Register Timeline as a seventh fixed destination. For an order that predates it, insert it immediately after Calendar in derived order; do not write a migration. Explicit orders remain configurable. Separate calendar and timeline active states. Keep the current workspace scope and existing all-workspace restriction.
- Rename the footer section and link while retaining its existing timed-task/event list and Day navigation.
- Add No dates as a ready-to-use row among the built-in choices, opening the existing filter page with all three conditions. Users can edit/save/pin through existing controls; do not auto-create persistent views; keep the existing address-query history and draft behavior. Preserve the filter query in the router’s tracked address so reload and Back keep all conditions; unrelated item-opening parameters remain separate. A date-only due or Someday counts as set. Creation/completion timestamps and duration estimates are not scheduling dates.
- No dependencies or data-model changes: negligible code/image/memory growth. Two-row content chrome, seven default task properties and three vertical regions remain unchanged. The explicit user request authorizes raising the primary-destination budget to seven; no new shortcuts.
- Verify focused navigation/filter tests and repository checks, inspect before/after desktop/phone light/dark, then back up and deploy a new version with rollback.

## Risks / Trade-offs
A seventh destination takes one sidebar row. Very narrow screens use the existing scrollable drawer. No dates opens an editable filter rather than silently saving a view. Old native clients retain their own navigation.
