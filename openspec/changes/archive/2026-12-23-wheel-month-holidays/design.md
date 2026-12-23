## Context
The shared six-week grid supports keyboard and arrow navigation. The main month grid also shows workload and events.
## Goals / Non-Goals
Browse across years while leaving the selected dates intact. Retain scrolling outside the picker and browser zoom. Keep recurrence and working-day calculations unchanged.
## Decisions
Scope a non-passive wheel listener to the mounted grid wrapper. Accumulate small deltas and suppress inertia. Keep dated State Council schedules offline for Chinese language only and expose full names in accessible text.
## Risks / Trade-offs
Official notices must be updated annually. Unknown years have no guessed labels.
