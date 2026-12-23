package sync

import "testing"

func TestMoveKeepsSeriesDeadline(t *testing.T) {
	row := Entity{"recurrence": JSONOf("every sunday until 2027-04-01"), "deadline": JSONOf("2027-04-01")}
	if _, moves := movedDates(row, "2026-12-27", "2027-01-03")["deadline"]; moves {
		t.Fatal("advancing a linked series moved its end")
	}
}
