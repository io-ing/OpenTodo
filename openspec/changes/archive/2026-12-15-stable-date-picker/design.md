## Context
The tab updated after rendering and a date draft cleared before the local query refreshed.

## Goals / Non-Goals
Keep picker content and geometry stable without changing persistence.

## Decisions
Initialize per-open tab state from the requested field. Reserve space for Cancel and keep the chosen dates visible until the local write resolves and the live task catches up.

## Risks / Trade-offs
Restore saved values on failure. Preserve keyboard access and manual tab changes.
