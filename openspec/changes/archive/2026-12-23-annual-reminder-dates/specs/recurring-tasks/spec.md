## ADDED Requirements

### Requirement: Annual reminder dates
The annual preset SHALL allow choosing month, day, inclusive final year and a reminder at execution time, with a preview including the first occurrence and every subsequent date through the selected year. Saving SHALL use normal task and reminder operations with one undo.

#### Scenario: May renewal through 2030
- **WHEN** on 2026-12-23 the user chooses May 25 each year through 2030
- **THEN** the editor shows May 25 in 2027, 2028, 2029 and 2030 before saving, with the reminder time if enabled

#### Scenario: Reopening a saved schedule
- **WHEN** the task already has an on-time reminder and annual rule
- **THEN** the editor reflects the existing settings and avoids duplicate reminders
