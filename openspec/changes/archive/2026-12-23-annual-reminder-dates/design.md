## Context
The annual interval is anchored to the current due date. The existing relative reminder already fires on later occurrence days.
## Goals / Non-Goals
Keep a single task and one relative reminder. Keep other reminders and complex rules intact.
## Decisions
Compute the next valid month/day from today for new annual schedules. Preserve existing annual anchors until changed. Use the recurrence walker, include the anchor, and limit unbounded previews. Save the reminder and due in the same undo batch.
## Risks / Trade-offs
Delivery depends on notification permissions. Exact existing end dates remain unchanged until explicitly replaced.
