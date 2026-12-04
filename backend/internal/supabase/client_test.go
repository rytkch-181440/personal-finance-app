package supabase

import (
	"context"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"testing"
)

func TestSelectBuildsPostgRESTQuery(t *testing.T) {
	var gotAPIKey, gotAuthorization string
	var gotQuery url.Values

	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/rest/v1/transactions" {
			t.Fatalf("unexpected path: %s", r.URL.Path)
		}
		gotAPIKey = r.Header.Get("apikey")
		gotAuthorization = r.Header.Get("Authorization")
		gotQuery = r.URL.Query()
		w.Header().Set("Content-Type", "application/json")
		fmt.Fprint(w, `[{"id":"tx-1"}]`)
	}))
	defer server.Close()

	client := New(server.URL, "publishable-key")
	filters := url.Values{}
	filters.Set("user_id", "eq.user-1")
	filters.Add("occurred_on", "gte.2026-01-01")
	filters.Add("occurred_on", "lt.2026-02-01")
	filters.Set("order", "occurred_on.desc,created_at.desc")
	filters.Set("limit", "500")

	rows, err := client.Select(context.Background(), "transactions", "category_id,entry_type", filters, "access-token")
	if err != nil {
		t.Fatalf("Select returned error: %v", err)
	}
	if len(rows) != 1 || rows[0]["id"] != "tx-1" {
		t.Fatalf("unexpected rows: %#v", rows)
	}
	if gotAPIKey != "publishable-key" {
		t.Fatalf("unexpected apikey: %q", gotAPIKey)
	}
	if gotAuthorization != "Bearer access-token" {
		t.Fatalf("unexpected authorization: %q", gotAuthorization)
	}
	if gotQuery.Get("select") != "category_id,entry_type" {
		t.Fatalf("unexpected select: %q", gotQuery.Get("select"))
	}
	if gotQuery.Get("user_id") != "eq.user-1" {
		t.Fatalf("unexpected user_id filter: %q", gotQuery.Get("user_id"))
	}
	if got := gotQuery["occurred_on"]; len(got) != 2 || got[0] != "gte.2026-01-01" || got[1] != "lt.2026-02-01" {
		t.Fatalf("unexpected occurred_on filters: %#v", got)
	}
	if gotQuery.Get("order") != "occurred_on.desc,created_at.desc" {
		t.Fatalf("unexpected order: %q", gotQuery.Get("order"))
	}
	if gotQuery.Get("limit") != "500" {
		t.Fatalf("unexpected limit: %q", gotQuery.Get("limit"))
	}
}

func TestInsertSendsReturnRepresentation(t *testing.T) {
	var gotPrefer, gotContentType string
	var gotBody string

	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost || r.URL.Path != "/rest/v1/categories" {
			t.Fatalf("unexpected request: %s %s", r.Method, r.URL.Path)
		}
		gotPrefer = r.Header.Get("Prefer")
		gotContentType = r.Header.Get("Content-Type")
		body, _ := io.ReadAll(r.Body)
		gotBody = string(body)
		w.Header().Set("Content-Type", "application/json")
		fmt.Fprint(w, `[{"id":"cat-1"}]`)
	}))
	defer server.Close()

	client := New(server.URL, "publishable-key")
	rows, err := client.Insert(context.Background(), "categories", []map[string]any{{"name": "食費"}}, "access-token")
	if err != nil {
		t.Fatalf("Insert returned error: %v", err)
	}
	if len(rows) != 1 || rows[0]["id"] != "cat-1" {
		t.Fatalf("unexpected rows: %#v", rows)
	}
	if gotPrefer != "return=representation" {
		t.Fatalf("unexpected Prefer header: %q", gotPrefer)
	}
	if gotContentType != "application/json" {
		t.Fatalf("unexpected Content-Type: %q", gotContentType)
	}
	if gotBody != `[{"name":"食費"}]` {
		t.Fatalf("unexpected body: %q", gotBody)
	}
}
