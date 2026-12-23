# Design

## Context
The personal fork already has complete recurring project timelines. Calendar entry reads a remembered device mode; project layouts are nested in display menus. Completion cascading exists independently in web, server tools and rules.

## Goals / Non-Goals
Deliver the four requested behaviors and deploy with backup. No historical completion repair, new schema, new dependencies or native surface changes.

## Decisions
1. Keep explicit calendar routes and remembered mode for embedded project calendars, but global Calendar entry always routes to Month.
2. Lazy-load a global timeline route; compose existing TimelineView with local workspace tasks grouped by active project. Pass per-task permissions, and retain history in the task index. No materialized future tasks. Like project timelines, the combined project overview remains available by address independently of the workspace Calendar navigation switch.
3. Disable cascading at each completion planning boundary. Retain the old op field for additive schema compatibility, but remove the actionable preference; explain independent completion in its existing settings page. Explicit CLI --subtasks remains an intentional bulk selection; default completion changes only named tasks.
4. Add an accessible project layout group within the existing project header/navigation area. On phones expose it below the shell bar with four compact equal buttons. Calendar range actions share that navigation row when space permits. The explicit requirement for four direct layout choices takes precedence over hiding layouts behind the header action budget; do not add primary sidebar destinations.
5. Validate local projections, independent completion, routing and four-layout navigation; build once before Go checks, then run browser scenarios at 1280/390 in both themes. Back up current data and compose config while stopped, deploy a versioned local image, verify health and served asset identity; retain rollback image.

## Risks / Trade-offs
Older native clients that generate cascade ops themselves cannot be rewritten by the server without rejecting valid individual completions; the deployed PWA and server completion APIs use the new behavior. Existing completed children stay completed. Large workspaces share the existing timeline rendering limits.
