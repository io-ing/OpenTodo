## Context
A mid-screen trigger can leave just half the viewport for a six-week grid. Its natural height varies when changing fields or showing Clear.
## Goals / Non-Goals
Keep the project date controls reachable and the calendar steady after choosing a deadline. Preserve original date writes and keyboard dismissal.
## Decisions
Use a viewport-bounded frame for date editing. Keep header controls outside the scrollable content and replace the scrolling pane when changing fields.
## Risks / Trade-offs
On small screens the editor may need internal scrolling. Avoid changing unrelated overlay positioning.
