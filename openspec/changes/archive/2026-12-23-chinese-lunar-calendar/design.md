## Context
The Chinese UI marks official breaks. Browser lunar calendars can disagree by a day with published almanacs.
## Goals / Non-Goals
Render accurate dates on desktop and phone with a readable secondary line and no runtime service calls. Do not infer make-up workdays.
## Decisions
Derive month starts and solar terms from Hong Kong Observatory tables. Prefer festivals, then terms, then lunar month on day one or lunar day. Include all information in the accessible description. Load only for Chinese.
## Risks / Trade-offs
Restrict lunar calculations to verified calendar years. Keep other languages unchanged.
