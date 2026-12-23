## Context
Project rows are flattened before drawing bars. The overview builds a tree per project.

## Goals / Non-Goals
Hide whole branches with one click. Preserve dates, zoom, child choices and list preferences. No scheduling changes.

## Decisions
Use the existing tree and local preference hook with a timeline key. Flatten only visible rows for rendering and keyboard selection. Compute the axis from all filtered tasks. Keep standalone undated tasks under Unscheduled.

## Risks / Trade-offs
Nested and completed tasks, mobile hit areas and dependency endpoints require regression coverage.
