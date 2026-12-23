## ADDED Requirements

### Requirement: Chinese calendar day annotations
In Chinese, calendar days SHALL show a festival name, otherwise a solar term, otherwise the lunar day or month name on day one. A workday or rest badge SHALL remain independent. The full description SHALL retain coinciding information.

#### Scenario: Spring Festival is distinct from the start of the break
- **WHEN** February 2027 is shown in Chinese
- **THEN** February 5 shows New Year's Eve, February 6 shows Spring Festival, February 7 shows the second lunar day, and each has a rest badge

#### Scenario: Non-Chinese calendar
- **WHEN** another interface language is selected
- **THEN** the day cells retain the original labels
