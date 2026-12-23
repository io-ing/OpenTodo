## MODIFIED Requirements

### Requirement: List reflow
When a local action changes which rows a visible list shows or where they sit (completion, reschedule, drag and drop, a bulk action, Undo, a drop on the sidebar), the list SHALL animate rows that stay to their new places and fade in rows that arrive, within the moment duration, using the browser's view transition and no library. The list SHALL animate at most a bounded number of rows (the rows on screen, never more than 40); a change that affects more rows, a change that arrives from sync or another device, a change while a text field in the list has focus or a tabbed task date editor is open, and every change under reduced motion SHALL apply instantly with no transition. In a browser without view transitions the list SHALL update instantly and work the same. A transition SHALL never delay the write it accompanies, and a new change during a running transition SHALL cut the running one short rather than wait.

#### Scenario: Reschedule in Today
- **WHEN** the user presses the schedule key on a task in Today and picks Tomorrow outside the tabbed date editor
- **THEN** the task's row fades out, the rows below slide up to close the gap, and the Today count changes at the same moment

#### Scenario: Drag to another section
- **WHEN** the user drops a row into another section of a project list
- **THEN** the row travels to its new place and the rows of both sections slide to make and close room

#### Scenario: Sync batch applies instantly
- **WHEN** another device reschedules five tasks and the batch arrives while Today is open
- **THEN** the list shows the new state without any row movement animation

#### Scenario: Too many rows
- **WHEN** a bulk action moves 60 tasks out of the open list
- **THEN** the list updates instantly with no transition

#### Scenario: Browser without the API
- **WHEN** the list is used in a browser that lacks view transitions and the user reschedules a task
- **THEN** the task moves at once and nothing else differs

#### Scenario: Typing is never interrupted
- **WHEN** the user is editing a title in place and a drag elsewhere in the list drops
- **THEN** the list updates instantly and the title field keeps focus and its caret

#### Scenario: Switch date tabs on blur
- **WHEN** an execution date is erased and Start is clicked while a task list is mounted
- **THEN** the edit applies immediately with existing offline writes and normal sync, without task snapshots over the panel, and Start opens on the first click
