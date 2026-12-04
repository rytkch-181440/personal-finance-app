package supabase

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
)

type Client struct {
	baseURL        string
	publishableKey string
	httpClient     *http.Client
}

type APIError struct {
	StatusCode int
	Message    string
}

func (e *APIError) Error() string {
	return fmt.Sprintf("supabase API error: status=%d", e.StatusCode)
}

func New(supabaseURL, publishableKey string) *Client {
	return &Client{
		baseURL:        strings.TrimRight(strings.TrimSpace(supabaseURL), "/"),
		publishableKey: strings.TrimSpace(publishableKey),
		httpClient:     &http.Client{Timeout: 15 * time.Second},
	}
}

func (c *Client) SignInWithPassword(ctx context.Context, email, password string) (map[string]any, error) {
	body := map[string]any{"email": email, "password": password}
	return c.authRequest(ctx, http.MethodPost, "/auth/v1/token?grant_type=password", body)
}

func (c *Client) RefreshSession(ctx context.Context, refreshToken string) (map[string]any, error) {
	body := map[string]any{"refresh_token": refreshToken}
	return c.authRequest(ctx, http.MethodPost, "/auth/v1/token?grant_type=refresh_token", body)
}

func (c *Client) GetUser(ctx context.Context, accessToken string) (map[string]any, error) {
	statusCode, responseBody, err := c.do(ctx, http.MethodGet, "/auth/v1/user", nil, nil, accessToken, "")
	if err != nil {
		return nil, err
	}
	if statusCode < 200 || statusCode >= 300 {
		return nil, newAPIError(statusCode, responseBody)
	}
	return decodeObject(responseBody)
}

func (c *Client) Select(ctx context.Context, table, selectQuery string, filters url.Values, accessToken string) ([]map[string]any, error) {
	if selectQuery == "" {
		selectQuery = "*"
	}
	query := cloneValues(filters)
	query.Set("select", selectQuery)
	statusCode, responseBody, err := c.do(ctx, http.MethodGet, "/rest/v1/"+table, query, nil, accessToken, "")
	if err != nil {
		return nil, err
	}
	if statusCode < 200 || statusCode >= 300 {
		return nil, newAPIError(statusCode, responseBody)
	}
	return decodeArray(responseBody)
}

func (c *Client) Insert(ctx context.Context, table string, rows any, accessToken string) ([]map[string]any, error) {
	statusCode, responseBody, err := c.do(ctx, http.MethodPost, "/rest/v1/"+table, nil, rows, accessToken, "return=representation")
	if err != nil {
		return nil, err
	}
	if statusCode < 200 || statusCode >= 300 {
		return nil, newAPIError(statusCode, responseBody)
	}
	return decodeArray(responseBody)
}

func (c *Client) Update(ctx context.Context, table string, filters url.Values, payload map[string]any, accessToken string) ([]map[string]any, error) {
	statusCode, responseBody, err := c.do(ctx, http.MethodPatch, "/rest/v1/"+table, filters, payload, accessToken, "return=representation")
	if err != nil {
		return nil, err
	}
	if statusCode < 200 || statusCode >= 300 {
		return nil, newAPIError(statusCode, responseBody)
	}
	return decodeArray(responseBody)
}

func (c *Client) Delete(ctx context.Context, table string, filters url.Values, accessToken string) ([]map[string]any, error) {
	statusCode, responseBody, err := c.do(ctx, http.MethodDelete, "/rest/v1/"+table, filters, nil, accessToken, "return=representation")
	if err != nil {
		return nil, err
	}
	if statusCode < 200 || statusCode >= 300 {
		return nil, newAPIError(statusCode, responseBody)
	}
	return decodeArray(responseBody)
}

func (c *Client) authRequest(ctx context.Context, method, path string, body any) (map[string]any, error) {
	statusCode, responseBody, err := c.do(ctx, method, path, nil, body, "", "")
	if err != nil {
		return nil, err
	}
	if statusCode < 200 || statusCode >= 300 {
		return nil, newAPIError(statusCode, responseBody)
	}
	return decodeObject(responseBody)
}

func (c *Client) do(ctx context.Context, method, path string, query url.Values, body any, accessToken, prefer string) (int, []byte, error) {
	if c.baseURL == "" || c.publishableKey == "" {
		return 0, nil, fmt.Errorf("supabase is not configured")
	}

	requestURL := c.baseURL + path
	if encoded := query.Encode(); encoded != "" {
		if strings.Contains(requestURL, "?") {
			requestURL += "&" + encoded
		} else {
			requestURL += "?" + encoded
		}
	}

	var requestBody io.Reader
	if body != nil {
		payload, err := json.Marshal(body)
		if err != nil {
			return 0, nil, err
		}
		requestBody = bytes.NewReader(payload)
	}

	req, err := http.NewRequestWithContext(ctx, method, requestURL, requestBody)
	if err != nil {
		return 0, nil, err
	}
	req.Header.Set("apikey", c.publishableKey)
	req.Header.Set("Accept", "application/json")
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	if accessToken != "" {
		req.Header.Set("Authorization", "Bearer "+accessToken)
	}
	if prefer != "" {
		req.Header.Set("Prefer", prefer)
	}

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return 0, nil, err
	}
	defer resp.Body.Close()

	responseBody, err := io.ReadAll(io.LimitReader(resp.Body, 10<<20))
	if err != nil {
		return 0, nil, err
	}
	return resp.StatusCode, responseBody, nil
}

func newAPIError(statusCode int, body []byte) *APIError {
	return &APIError{StatusCode: statusCode, Message: extractErrorMessage(body)}
}

func extractErrorMessage(body []byte) string {
	var payload map[string]any
	if err := json.Unmarshal(body, &payload); err != nil {
		return ""
	}
	for _, key := range []string{"message", "msg", "error_description", "error"} {
		if value, ok := payload[key].(string); ok && value != "" {
			return value
		}
	}
	return ""
}

func decodeObject(body []byte) (map[string]any, error) {
	if len(body) == 0 {
		return map[string]any{}, nil
	}
	decoder := json.NewDecoder(bytes.NewReader(body))
	decoder.UseNumber()
	var payload map[string]any
	if err := decoder.Decode(&payload); err != nil {
		return nil, err
	}
	return payload, nil
}

func decodeArray(body []byte) ([]map[string]any, error) {
	if len(body) == 0 {
		return []map[string]any{}, nil
	}
	decoder := json.NewDecoder(bytes.NewReader(body))
	decoder.UseNumber()
	var payload []map[string]any
	if err := decoder.Decode(&payload); err != nil {
		var single map[string]any
		singleDecoder := json.NewDecoder(bytes.NewReader(body))
		singleDecoder.UseNumber()
		if singleErr := singleDecoder.Decode(&single); singleErr == nil {
			return []map[string]any{single}, nil
		}
		return nil, err
	}
	return payload, nil
}

func cloneValues(values url.Values) url.Values {
	cloned := url.Values{}
	for key, vals := range values {
		for _, value := range vals {
			cloned.Add(key, value)
		}
	}
	return cloned
}
