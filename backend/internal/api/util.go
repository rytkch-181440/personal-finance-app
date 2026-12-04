package api

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
)

const authContextKey = "authContext"

type authContext struct {
	UserID      string
	AccessToken string
}

var (
	datePattern      = regexp.MustCompile(`^\d{4}-\d{2}-\d{2}$`)
	yearMonthPattern = regexp.MustCompile(`^\d{4}-\d{2}$`)
)

func abortWithDetail(c *gin.Context, status int, detail string) {
	c.AbortWithStatusJSON(status, gin.H{"detail": detail})
}

func validationError(c *gin.Context, detail string) {
	abortWithDetail(c, http.StatusUnprocessableEntity, detail)
}

func internalError(c *gin.Context) {
	abortWithDetail(c, http.StatusInternalServerError, "Internal server error")
}

func readJSONMap(c *gin.Context) (map[string]json.RawMessage, bool) {
	raw, err := io.ReadAll(io.LimitReader(c.Request.Body, 1<<20))
	if err != nil || len(bytes.TrimSpace(raw)) == 0 {
		validationError(c, "Request body is required")
		return nil, false
	}

	var payload map[string]json.RawMessage
	if err := json.Unmarshal(raw, &payload); err != nil || payload == nil {
		validationError(c, "Request body must be a JSON object")
		return nil, false
	}
	return payload, true
}

func decodeRawValue(raw json.RawMessage) (any, error) {
	decoder := json.NewDecoder(bytes.NewReader(raw))
	decoder.UseNumber()
	var value any
	if err := decoder.Decode(&value); err != nil {
		return nil, err
	}
	return value, nil
}

func asString(value any) (string, bool) {
	text, ok := value.(string)
	return text, ok
}

func asInt(value any) (int, bool) {
	number, ok := value.(json.Number)
	if !ok {
		return 0, false
	}
	parsed, err := strconv.ParseInt(number.String(), 10, 0)
	if err != nil {
		return 0, false
	}
	return int(parsed), true
}

func isNull(value any) bool {
	return value == nil
}

func stringLength(value string) int {
	return utf8.RuneCountInString(value)
}

func validEntryType(value string) bool {
	return value == "expense" || value == "income"
}

func validTransactionSource(value string) bool {
	return value == "manual" || value == "csv"
}

func validDate(value string) bool {
	if !datePattern.MatchString(value) {
		return false
	}
	_, err := time.Parse("2006-01-02", value)
	return err == nil
}

func validYearMonth(value string) bool {
	if !yearMonthPattern.MatchString(value) {
		return false
	}
	month, err := strconv.Atoi(value[5:7])
	return err == nil && month >= 1 && month <= 12
}

func parseYearMonth(yearMonth string) (int, int, error) {
	if !validYearMonth(yearMonth) {
		return 0, 0, fmt.Errorf("invalid year month")
	}
	year, _ := strconv.Atoi(yearMonth[:4])
	month, _ := strconv.Atoi(yearMonth[5:7])
	return year, month, nil
}

func monthStart(yearMonth string) (string, error) {
	if _, _, err := parseYearMonth(yearMonth); err != nil {
		return "", err
	}
	return yearMonth + "-01", nil
}

func nextMonthStart(yearMonth string) (string, error) {
	year, month, err := parseYearMonth(yearMonth)
	if err != nil {
		return "", err
	}
	if month == 12 {
		year++
		month = 1
	} else {
		month++
	}
	return fmt.Sprintf("%04d-%02d-01", year, month), nil
}

func monthBounds(yearMonth string) (string, string, error) {
	start, err := monthStart(yearMonth)
	if err != nil {
		return "", "", err
	}
	end, err := nextMonthStart(yearMonth)
	if err != nil {
		return "", "", err
	}
	return start, end, nil
}

func monthBoundsForDate(date string) (string, string, error) {
	if len(date) < 7 {
		return "", "", fmt.Errorf("invalid date")
	}
	return monthBounds(date[:7])
}

func bearerToken(c *gin.Context) (string, bool) {
	header := strings.TrimSpace(c.GetHeader("Authorization"))
	if header == "" {
		c.Header("WWW-Authenticate", "Bearer")
		abortWithDetail(c, http.StatusUnauthorized, "A Supabase access token is required")
		return "", false
	}
	parts := strings.SplitN(header, " ", 2)
	if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") || strings.TrimSpace(parts[1]) == "" {
		c.Header("WWW-Authenticate", "Bearer")
		abortWithDetail(c, http.StatusUnauthorized, "A Supabase access token is required")
		return "", false
	}
	return strings.TrimSpace(parts[1]), true
}

func authenticated(c *gin.Context) (authContext, bool) {
	value, ok := c.Get(authContextKey)
	if !ok {
		return authContext{}, false
	}
	auth, ok := value.(authContext)
	return auth, ok
}
