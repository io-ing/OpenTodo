## Why
A browser list transition can draw task labels over the open scheduler and swallow the next tab click.

## What Changes
Skip row transitions while the project scheduler or tabbed date editor is open. Place each date field above its presets.

## Capabilities
### Modified Capabilities
- `task-list-presentation` avoids overlay capture.
- `start-dates` and `deadlines` keep date inputs aligned.

## Impact
Web UI fix outside the roadmap. No data or native changes.
