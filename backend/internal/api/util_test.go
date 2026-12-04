package api

import "testing"

func TestMonthBounds(t *testing.T) {
	tests := []struct {
		month string
		start string
		end   string
	}{
		{month: "2026-01", start: "2026-01-01", end: "2026-02-01"},
		{month: "2026-12", start: "2026-12-01", end: "2027-01-01"},
		{month: "2024-02", start: "2024-02-01", end: "2024-03-01"},
	}
	for _, tt := range tests {
		start, end, err := monthBounds(tt.month)
		if err != nil {
			t.Fatalf("monthBounds(%q) returned error: %v", tt.month, err)
		}
		if start != tt.start || end != tt.end {
			t.Fatalf("monthBounds(%q) = (%q, %q), want (%q, %q)", tt.month, start, end, tt.start, tt.end)
		}
	}
}

func TestMonthBoundsForDate(t *testing.T) {
	start, end, err := monthBoundsForDate("2026-12-31")
	if err != nil {
		t.Fatalf("monthBoundsForDate returned error: %v", err)
	}
	if start != "2026-12-01" || end != "2027-01-01" {
		t.Fatalf("unexpected bounds: %q %q", start, end)
	}
}

func TestValidDateAndYearMonth(t *testing.T) {
	if !validDate("2026-02-28") {
		t.Fatal("expected valid date")
	}
	if validDate("2026-02-30") {
		t.Fatal("expected invalid date")
	}
	if !validYearMonth("2026-12") {
		t.Fatal("expected valid year month")
	}
	if validYearMonth("2026-13") {
		t.Fatal("expected invalid year month")
	}
}

func TestSplitAggregateKey(t *testing.T) {
	parts := splitAggregateKey("category-id\x00expense")
	if parts[0] != "category-id" || parts[1] != "expense" {
		t.Fatalf("unexpected parts: %#v", parts)
	}
}
