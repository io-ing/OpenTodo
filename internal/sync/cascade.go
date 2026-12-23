package sync

import (
	"context"
	"encoding/json"
)

// KeepsOpenSubtasks preserves the compatibility contract used by server completion paths.
// Task completion is independent of parentage, regardless of the legacy preference.
func (s *Service) KeepsOpenSubtasks(context.Context, string) (bool, error) {
	return true, nil
}

// CompletionCascade never adds descendants to a completion (planning-controls).
// The signature remains shared by public task pages and public project links.
func (s *Service) CompletionCascade(context.Context, string, string, map[string]json.RawMessage, Entity) ([]string, error) {
	return nil, nil
}
