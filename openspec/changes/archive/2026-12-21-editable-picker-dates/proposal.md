## Why
Editing one digit of the Chinese weekday label gives an invalid date. A past date can also lose its year.

## What Changes
Show an editable full numeric date during focus. Accept Chinese dates with a weekday and recompute the weekday from the date.

## Capabilities
### Modified Capabilities
- `date-time-preferences` supports editing a selected date.

## Impact
Shared web picker and local date parser. No storage changes.

This fixes existing behavior outside the roadmap. Quick-add task extraction, data migrations and native controls are out of scope.
