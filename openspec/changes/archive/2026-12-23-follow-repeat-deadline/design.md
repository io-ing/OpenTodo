## Context
Clients already support inclusive until dates.
## Goals / Non-Goals
Support either order of setting a deadline and repetition. Keep count rules and stored unbounded rules intact on read.
## Decisions
Encode linking by equality of deadline and until for interoperability. Explicitly choosing the same end date also links it. Use normal undoable task operations. Removing a linked deadline removes its end.
## Risks / Trade-offs
An existing equal date pair also follows on edit. Older clients may still move the deadline when advancing but respect until.
