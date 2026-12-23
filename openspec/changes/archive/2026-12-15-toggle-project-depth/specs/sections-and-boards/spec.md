## ADDED Requirements

### Requirement: Toggle project depth
The project list SHALL provide a single action to collapse a fully expanded outline to sections or, without sections, root tasks. Otherwise it SHALL expand all branches. An adjacent menu SHALL preserve explicit depth selection. Both actions SHALL work offline with existing local preferences and leave synced task data unchanged across clients.

#### Scenario: Toggle from a partial outline
- **WHEN** a user chooses level one and activates the main button twice in a grouped project with subtasks
- **THEN** all branches open and then only section headings remain

#### Scenario: Ungrouped list
- **WHEN** a user collapses an expanded list without sections
- **THEN** root tasks remain visible
