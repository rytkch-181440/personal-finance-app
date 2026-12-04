package api

import (
	"encoding/json"
	"net/http"

	"github.com/gin-gonic/gin"

	"be/internal/supabase"
)

type tokenResponse struct {
	AccessToken  string `json:"access_token"`
	RefreshToken string `json:"refresh_token"`
	TokenType    string `json:"token_type"`
	ExpiresIn    int    `json:"expires_in"`
}

func (s *Server) getAccessToken(c *gin.Context) {
	body, ok := readJSONMap(c)
	if !ok {
		return
	}
	email, ok := requiredString(body, "email")
	if !ok {
		validationError(c, "email is required")
		return
	}
	password, ok := requiredString(body, "password")
	if !ok {
		validationError(c, "password is required")
		return
	}
	if !s.config.SupabaseConfigured() {
		abortWithDetail(c, http.StatusInternalServerError, "Supabase is not configured")
		return
	}

	session, err := s.supabase.SignInWithPassword(c.Request.Context(), email, password)
	if err != nil {
		status, detail := mapAuthTokenError(err, "Invalid email or password", "Authentication failed")
		abortWithDetail(c, status, detail)
		return
	}
	respondWithSession(c, session)
}

func (s *Server) refreshAccessToken(c *gin.Context) {
	body, ok := readJSONMap(c)
	if !ok {
		return
	}
	refreshToken, ok := requiredString(body, "refresh_token")
	if !ok {
		validationError(c, "refresh_token is required")
		return
	}
	if !s.config.SupabaseConfigured() {
		abortWithDetail(c, http.StatusInternalServerError, "Supabase is not configured")
		return
	}

	session, err := s.supabase.RefreshSession(c.Request.Context(), refreshToken)
	if err != nil {
		status, detail := mapAuthTokenError(err, "Invalid refresh token", "Invalid refresh token")
		abortWithDetail(c, status, detail)
		return
	}
	respondWithSession(c, session)
}

func (s *Server) getCurrentUser(c *gin.Context) {
	auth, ok := authenticated(c)
	if !ok {
		internalError(c)
		return
	}
	c.JSON(http.StatusOK, gin.H{"id": auth.UserID})
}

func requiredString(body map[string]json.RawMessage, key string) (string, bool) {
	raw, ok := body[key]
	if !ok {
		return "", false
	}
	value, err := decodeRawValue(raw)
	if err != nil {
		return "", false
	}
	text, ok := asString(value)
	if !ok || isNull(value) {
		return "", false
	}
	return text, true
}

func respondWithSession(c *gin.Context, session map[string]any) {
	accessToken, _ := session["access_token"].(string)
	refreshToken, _ := session["refresh_token"].(string)
	tokenType, _ := session["token_type"].(string)
	expiresIn, _ := asInt(session["expires_in"])

	if accessToken == "" || refreshToken == "" {
		abortWithDetail(c, http.StatusUnauthorized, "Authentication did not return a session")
		return
	}
	if tokenType == "" {
		tokenType = "bearer"
	}

	c.JSON(http.StatusOK, tokenResponse{
		AccessToken:  accessToken,
		RefreshToken: refreshToken,
		TokenType:    tokenType,
		ExpiresIn:    expiresIn,
	})
}

func mapAuthTokenError(err error, invalidDetail, failedDetail string) (int, string) {
	if apiErr, ok := err.(*supabase.APIError); ok {
		if apiErr.StatusCode == http.StatusTooManyRequests {
			return http.StatusTooManyRequests, "Too many authentication attempts"
		}
		if apiErr.StatusCode == http.StatusBadRequest || apiErr.StatusCode == http.StatusUnauthorized {
			return http.StatusUnauthorized, invalidDetail
		}
		return http.StatusBadGateway, "Supabase authentication failed"
	}
	return http.StatusBadGateway, "Supabase authentication failed"
}
