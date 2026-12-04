package api

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"be/internal/config"
)

func testConfig(supabaseURL string) config.Config {
	return config.Config{
		SupabaseURL:            supabaseURL,
		SupabasePublishableKey: "publishable-key",
		FrontendOrigins:        []string{"http://localhost:3000"},
		Host:                   "127.0.0.1",
		Port:                   "8000",
	}
}

func performRequest(router http.Handler, method, path, body string, headers map[string]string) *httptest.ResponseRecorder {
	var reader *strings.Reader
	if body == "" {
		reader = strings.NewReader("")
	} else {
		reader = strings.NewReader(body)
	}
	req := httptest.NewRequest(method, path, reader)
	for key, value := range headers {
		req.Header.Set(key, value)
	}
	if body != "" {
		req.Header.Set("Content-Type", "application/json")
	}
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)
	return w
}

func TestHealthCheck(t *testing.T) {
	router := NewServer(testConfig("http://supabase.test")).Router()
	w := performRequest(router, http.MethodGet, "/health", "", nil)
	if w.Code != http.StatusOK {
		t.Fatalf("unexpected status: %d body=%s", w.Code, w.Body.String())
	}
	var payload map[string]string
	if err := json.Unmarshal(w.Body.Bytes(), &payload); err != nil {
		t.Fatalf("invalid JSON: %v", err)
	}
	if payload["status"] != "ok" {
		t.Fatalf("unexpected payload: %#v", payload)
	}
}

func TestAuthToken(t *testing.T) {
	var gotGrantType, gotAPIKey, gotBody string
	supabaseServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/auth/v1/token" {
			t.Fatalf("unexpected path: %s", r.URL.Path)
		}
		gotGrantType = r.URL.Query().Get("grant_type")
		gotAPIKey = r.Header.Get("apikey")
		body, _ := io.ReadAll(r.Body)
		gotBody = string(body)
		w.Header().Set("Content-Type", "application/json")
		fmt.Fprint(w, `{"access_token":"access","refresh_token":"refresh","token_type":"bearer","expires_in":3600}`)
	}))
	defer supabaseServer.Close()

	router := NewServer(testConfig(supabaseServer.URL)).Router()
	w := performRequest(router, http.MethodPost, "/auth/token", `{"email":"user@example.com","password":"secret"}`, nil)
	if w.Code != http.StatusOK {
		t.Fatalf("unexpected status: %d body=%s", w.Code, w.Body.String())
	}
	if gotGrantType != "password" {
		t.Fatalf("unexpected grant_type: %q", gotGrantType)
	}
	if gotAPIKey != "publishable-key" {
		t.Fatalf("unexpected apikey: %q", gotAPIKey)
	}
	if !strings.Contains(gotBody, `"email":"user@example.com"`) || !strings.Contains(gotBody, `"password":"secret"`) {
		t.Fatalf("unexpected body: %q", gotBody)
	}

	var payload tokenResponse
	if err := json.Unmarshal(w.Body.Bytes(), &payload); err != nil {
		t.Fatalf("invalid JSON: %v", err)
	}
	if payload.AccessToken != "access" || payload.RefreshToken != "refresh" || payload.ExpiresIn != 3600 {
		t.Fatalf("unexpected token response: %#v", payload)
	}
}

func TestProtectedRouteRequiresBearerToken(t *testing.T) {
	router := NewServer(testConfig("http://supabase.test")).Router()
	w := performRequest(router, http.MethodGet, "/categories", "", nil)
	if w.Code != http.StatusUnauthorized {
		t.Fatalf("unexpected status: %d body=%s", w.Code, w.Body.String())
	}
	var payload map[string]string
	if err := json.Unmarshal(w.Body.Bytes(), &payload); err != nil {
		t.Fatalf("invalid JSON: %v", err)
	}
	if payload["detail"] != "A Supabase access token is required" {
		t.Fatalf("unexpected detail: %#v", payload)
	}
}

func TestListCategories(t *testing.T) {
	var gotUserPath, gotRestPath string
	var gotUserAuth, gotRestAuth, gotRestAPIKey, gotOrder string

	supabaseServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch r.URL.Path {
		case "/auth/v1/user":
			gotUserPath = r.URL.Path
			gotUserAuth = r.Header.Get("Authorization")
			fmt.Fprint(w, `{"id":"user-1"}`)
		case "/rest/v1/categories":
			gotRestPath = r.URL.Path
			gotRestAuth = r.Header.Get("Authorization")
			gotRestAPIKey = r.Header.Get("apikey")
			gotOrder = r.URL.Query().Get("order")
			fmt.Fprint(w, `[{"id":"cat-1","user_id":"user-1","type":"expense","name":"食費"}]`)
		default:
			t.Fatalf("unexpected path: %s", r.URL.Path)
		}
	}))
	defer supabaseServer.Close()

	router := NewServer(testConfig(supabaseServer.URL)).Router()
	w := performRequest(router, http.MethodGet, "/categories", "", map[string]string{"Authorization": "Bearer access-token"})
	if w.Code != http.StatusOK {
		t.Fatalf("unexpected status: %d body=%s", w.Code, w.Body.String())
	}
	if gotUserPath != "/auth/v1/user" || gotUserAuth != "Bearer access-token" {
		t.Fatalf("unexpected auth user request: %s %q", gotUserPath, gotUserAuth)
	}
	if gotRestPath != "/rest/v1/categories" || gotRestAuth != "Bearer access-token" || gotRestAPIKey != "publishable-key" {
		t.Fatalf("unexpected rest request: %s auth=%q apikey=%q", gotRestPath, gotRestAuth, gotRestAPIKey)
	}
	if gotOrder != "sort_order.asc,name.asc" {
		t.Fatalf("unexpected order: %q", gotOrder)
	}

	var payload []map[string]any
	if err := json.Unmarshal(w.Body.Bytes(), &payload); err != nil {
		t.Fatalf("invalid JSON: %v", err)
	}
	if len(payload) != 1 || payload[0]["id"] != "cat-1" {
		t.Fatalf("unexpected payload: %#v", payload)
	}
}

func TestListCategoriesEmptyDoesNotSeed(t *testing.T) {
	restCalls := 0
	supabaseServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch r.URL.Path {
		case "/auth/v1/user":
			fmt.Fprint(w, `{"id":"user-1"}`)
		case "/rest/v1/categories":
			if r.Method != http.MethodGet {
				t.Fatalf("unexpected method: %s", r.Method)
			}
			restCalls++
			fmt.Fprint(w, `[]`)
		default:
			t.Fatalf("unexpected path: %s", r.URL.Path)
		}
	}))
	defer supabaseServer.Close()

	router := NewServer(testConfig(supabaseServer.URL)).Router()
	w := performRequest(router, http.MethodGet, "/categories", "", map[string]string{"Authorization": "Bearer access-token"})
	if w.Code != http.StatusOK {
		t.Fatalf("unexpected status: %d body=%s", w.Code, w.Body.String())
	}
	if restCalls != 1 {
		t.Fatalf("expected exactly one categories select, got %d", restCalls)
	}
	var payload []map[string]any
	if err := json.Unmarshal(w.Body.Bytes(), &payload); err != nil {
		t.Fatalf("invalid JSON: %v", err)
	}
	if len(payload) != 0 {
		t.Fatalf("expected empty categories, got %#v", payload)
	}
}

func TestCORSPreflight(t *testing.T) {
	router := NewServer(testConfig("http://supabase.test")).Router()
	w := performRequest(router, http.MethodOptions, "/categories", "", map[string]string{
		"Origin": "http://localhost:3000",
	})
	if w.Code != http.StatusNoContent {
		t.Fatalf("unexpected status: %d", w.Code)
	}
	if got := w.Header().Get("Access-Control-Allow-Origin"); got != "http://localhost:3000" {
		t.Fatalf("unexpected allow origin: %q", got)
	}
	if got := w.Header().Get("Access-Control-Allow-Methods"); !strings.Contains(got, "PATCH") {
		t.Fatalf("unexpected allow methods: %q", got)
	}
}
