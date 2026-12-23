---
title: A project on a timeline
summary: Show a project's tasks as bars from their start to their deadline, drag them to reschedule, and see which tasks wait for which.
audience: user
section: Guides
specs: [project-timeline, recurring-schedule]
screens: [project-timeline]
order: 31
---
# A project on a timeline

<picture><source srcset="images/project-list-dark.webp" media="(prefers-color-scheme: dark)"><img src="images/project-list-light.webp" alt="A project’s tasks with their dates, the starting point for its timeline."></picture>

Click **Timeline** in the project's row of **List**, **Board**, **Timeline** and **Calendar** buttons. Each task is a row under its section, with subtasks indented. Completed work stays visible. **Fit** shows the whole dated plan: its tasks, recorded history and the end of finite repeating plans. A repeat without an end initially reaches one year ahead.

## Navigate the plan

Use **Zoom in**, or **Days** and **Weeks** in Display options, to inspect dates. Scroll horizontally; at either edge the date axis extends while keeping your place. **Earlier**, **Today** and **Later**, or `[`, `t` and `]`, move through the range. **Date range** chooses its start and end; **Fit** returns to the overview.

A green line marks today. Each bar spans the earliest to latest of the task's start, due date and deadline. A single date gives a one-day bar; a diamond marks the deadline. Open tasks past their due date or deadline turn red. Completed bars stay at their planned dates with a muted completed style. Undated tasks and Someday wait under **Unscheduled**.

At a detailed scale, drag an ordinary open task's bar to move its dates together, or drag an end to set its start or deadline. On touch, hold before dragging; a swipe scrolls. Holding a drag at an edge scrolls the dates underneath it. Arrow keys move the selected task one day; Shift with an arrow changes its deadline. Changes offer Undo and work offline.

Dependency arrows connect open tasks in the project. Moving one never moves its dependents. Viewers can inspect the timeline but cannot change dates.

## Repeating work

Each repeating task occupies one lane containing its recorded, current and future occurrences. Completed blocks stay on their planned dates; select one to see its actual completion time. Skipped blocks are faint and future blocks have a dashed edge.

Select a future occurrence to **Move to…** or **Skip this occurrence**. Only that occurrence changes, with Undo, also offline. Repeats based on completion time show estimated future dates and allow inspection only. Looking ahead does not create tasks.

## Recurring schedule

Task details have a separate, collapsible **Recurring schedule** below Subtasks, on phones and computers. It includes the task's own series and repeating descendants. Choose a date range and, when needed, a repeating task. **Show more** continues long schedules. Its dates, states and actions match the timeline.

Occurrence records are excluded from structural subtasks and their progress: six arrangements with twelve training records still have six subtasks. In a project's list, **Show completed tasks** keeps completed ordinary children under their original parent in sibling order, with struck-through titles. Boards and reusable lists keep their existing completed groups.

## All projects

The main **Calendar** entry opens **Month**. The sidebar’s **Timeline** entry, directly below Calendar, opens all active projects in the current workspace on one shared axis, grouped by project. Completed tasks and repeating plans remain visible, including offline. Editing follows each project’s permissions. The Calendar page also keeps its **Timeline** button. Use **Calendar** to return to Month.
