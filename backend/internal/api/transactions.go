package api

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strconv"

	"github.com/gin-gonic/gin"

	"be/internal/supabase"
)

func (s *Server) getTransactions(c *gin.Context) {
	auth, ok := authenticated(c)
	if !ok {
		internalError(c)
		return
	}

	occurredFrom := c.Query("occurred_from")
	occurredTo := c.Query("occurred_to")
	entryType := c.Query("entry_type")
	categoryID := c.Query("category_id")
	limit, ok := parseLimit(c)
	if !ok {
		return
	}
	if occurredFrom != "" && !validDate(occurredFrom) {
		validationError(c, "occurred_from must be a valid date")
		return
	}
	if occurredTo != "" && !validDate(occurredTo) {
		validationError(c, "occurred_to must be a valid date")
		return
	}
	if entryType != "" && !validEntryType(entryType) {
		validationError(c, "entry_type must be expense or income")
		return
	}

	filters := url.Values{}
	filters.Set("user_id", "eq."+auth.UserID)
	filters.Set("order", "occurred_on.desc,created_at.desc")
	filters.Set("limit", strconv.Itoa(limit))
	if occurredFrom != "" {
		filters.Add("occurred_on", "gte."+occurredFrom)
	}
	if occurredTo != "" {
		filters.Add("occurred_on", "lte."+occurredTo)
	}
	if entryType != "" {
		filters.Set("entry_type", "eq."+entryType)
	}
	if categoryID != "" {
		filters.Set("category_id", "eq."+categoryID)
	}

	rows, err := s.supabase.Select(c.Request.Context(), "transactions", "*", filters, auth.AccessToken)
	if err != nil {
		internalError(c)
		return
	}
	c.JSON(http.StatusOK, rows)
}

func parseLimit(c *gin.Context) (int, bool) {
	raw := c.Query("limit")
	if raw == "" {
		return 500, true
	}
	limit, err := strconv.Atoi(raw)
	if err != nil || limit < 1 || limit > 1000 {
		validationError(c, "limit must be between 1 and 1000")
		return 0, false
	}
	return limit, true
}

func (s *Server) createTransaction(c *gin.Context) {
	auth, ok := authenticated(c)
	if !ok {
		internalError(c)
		return
	}
	body, ok := readJSONMap(c)
	if !ok {
		return
	}

	payload, detail, valid := parseTransactionCreate(body, auth.UserID)
	if !valid {
		validationError(c, detail)
		return
	}

	rows, err := s.supabase.Insert(c.Request.Context(), "transactions", []map[string]any{payload}, auth.AccessToken)
	if err != nil {
		if _, ok := err.(*supabase.APIError); ok {
			abortWithDetail(c, http.StatusBadRequest, "Failed to create transaction")
			return
		}
		internalError(c)
		return
	}
	if len(rows) == 0 {
		internalError(c)
		return
	}

	occurredOn, _ := payload["occurred_on"].(string)
	if err := s.recomputeMonthTotals(c, auth, occurredOn); err != nil {
		internalError(c)
		return
	}
	c.JSON(http.StatusCreated, rows[0])
}

func (s *Server) updateTransaction(c *gin.Context) {
	auth, ok := authenticated(c)
	if !ok {
		internalError(c)
		return
	}

	existing, ok := s.getTransactionOr404(c, auth, c.Param("transaction_id"))
	if !ok {
		return
	}
	body, ok := readJSONMap(c)
	if !ok {
		return
	}
	payload, detail, valid := parseTransactionUpdate(body)
	if !valid {
		validationError(c, detail)
		return
	}
	if len(payload) == 0 {
		abortWithDetail(c, http.StatusBadRequest, "No fields to update")
		return
	}

	occurredOn := stringValue(existing["occurred_on"])
	if value, exists := payload["occurred_on"]; exists {
		if text, ok := value.(string); ok {
			occurredOn = text
		}
	}

	filters := url.Values{}
	filters.Set("id", "eq."+c.Param("transaction_id"))
	filters.Set("user_id", "eq."+auth.UserID)
	rows, err := s.supabase.Update(c.Request.Context(), "transactions", filters, payload, auth.AccessToken)
	if err != nil {
		if _, ok := err.(*supabase.APIError); ok {
			abortWithDetail(c, http.StatusBadRequest, "Failed to update transaction")
			return
		}
		internalError(c)
		return
	}
	if len(rows) == 0 {
		abortWithDetail(c, http.StatusNotFound, "Transaction not found")
		return
	}

	if err := s.recomputeMonthTotals(c, auth, stringValue(existing["occurred_on"])); err != nil {
		internalError(c)
		return
	}
	if occurredOn != stringValue(existing["occurred_on"]) {
		if err := s.recomputeMonthTotals(c, auth, occurredOn); err != nil {
			internalError(c)
			return
		}
	}
	c.JSON(http.StatusOK, rows[0])
}

func (s *Server) deleteTransaction(c *gin.Context) {
	auth, ok := authenticated(c)
	if !ok {
		internalError(c)
		return
	}

	existing, ok := s.getTransactionOr404(c, auth, c.Param("transaction_id"))
	if !ok {
		return
	}
	filters := url.Values{}
	filters.Set("id", "eq."+c.Param("transaction_id"))
	filters.Set("user_id", "eq."+auth.UserID)
	rows, err := s.supabase.Delete(c.Request.Context(), "transactions", filters, auth.AccessToken)
	if err != nil {
		internalError(c)
		return
	}
	if len(rows) == 0 {
		abortWithDetail(c, http.StatusNotFound, "Transaction not found")
		return
	}
	if err := s.recomputeMonthTotals(c, auth, stringValue(existing["occurred_on"])); err != nil {
		internalError(c)
		return
	}
	c.Status(http.StatusNoContent)
}

func (s *Server) getTransactionOr404(c *gin.Context, auth authContext, transactionID string) (map[string]any, bool) {
	filters := url.Values{}
	filters.Set("id", "eq."+transactionID)
	filters.Set("user_id", "eq."+auth.UserID)
	rows, err := s.supabase.Select(c.Request.Context(), "transactions", "*", filters, auth.AccessToken)
	if err != nil {
		internalError(c)
		return nil, false
	}
	if len(rows) == 0 {
		abortWithDetail(c, http.StatusNotFound, "Transaction not found")
		return nil, false
	}
	return rows[0], true
}

func (s *Server) recomputeMonthTotals(c *gin.Context, auth authContext, occurredOn string) error {
	start, end, err := monthBoundsForDate(occurredOn)
	if err != nil {
		return err
	}

	filters := url.Values{}
	filters.Set("user_id", "eq."+auth.UserID)
	filters.Add("occurred_on", "gte."+start)
	filters.Add("occurred_on", "lt."+end)
	rows, err := s.supabase.Select(c.Request.Context(), "transactions", "category_id,entry_type,amount", filters, auth.AccessToken)
	if err != nil {
		return err
	}

	type aggregate struct {
		totalAmount      int
		transactionCount int
	}
	aggregated := make(map[string]aggregate)
	for _, row := range rows {
		categoryID := stringValue(row["category_id"])
		entryType := stringValue(row["entry_type"])
		amount, ok := asInt(row["amount"])
		if !ok {
			return fmt.Errorf("invalid transaction amount")
		}
		key := categoryID + "\x00" + entryType
		slot := aggregated[key]
		slot.totalAmount += amount
		slot.transactionCount++
		aggregated[key] = slot
	}

	deleteFilters := url.Values{}
	deleteFilters.Set("user_id", "eq."+auth.UserID)
	deleteFilters.Add("year_month", "gte."+start)
	deleteFilters.Add("year_month", "lt."+end)
	if _, err := s.supabase.Delete(c.Request.Context(), "category_monthly_totals", deleteFilters, auth.AccessToken); err != nil {
		return err
	}

	if len(aggregated) == 0 {
		return nil
	}
	insertRows := make([]map[string]any, 0, len(aggregated))
	for key, value := range aggregated {
		parts := splitAggregateKey(key)
		insertRows = append(insertRows, map[string]any{
			"user_id":           auth.UserID,
			"year_month":        start,
			"category_id":       parts[0],
			"entry_type":        parts[1],
			"total_amount":      value.totalAmount,
			"transaction_count": value.transactionCount,
		})
	}
	_, err = s.supabase.Insert(c.Request.Context(), "category_monthly_totals", insertRows, auth.AccessToken)
	return err
}

func splitAggregateKey(key string) [2]string {
	for i := 0; i < len(key); i++ {
		if key[i] == 0 {
			return [2]string{key[:i], key[i+1:]}
		}
	}
	return [2]string{key, ""}
}

func parseTransactionCreate(body map[string]json.RawMessage, userID string) (map[string]any, string, bool) {
	payload := map[string]any{
		"user_id": userID,
		"memo":    nil,
		"source":  "manual",
	}

	categoryID, detail, ok := requiredStringField(body, "category_id", "category_id is required")
	if !ok {
		return nil, detail, false
	}
	payload["category_id"] = categoryID

	occurredOn, detail, ok := requiredDateField(body, "occurred_on")
	if !ok {
		return nil, detail, false
	}
	payload["occurred_on"] = occurredOn

	entryType, detail, ok := requiredEntryType(body, "entry_type")
	if !ok {
		return nil, detail, false
	}
	payload["entry_type"] = entryType

	amount, detail, ok := requiredPositiveAmount(body)
	if !ok {
		return nil, detail, false
	}
	payload["amount"] = amount

	if raw, exists := body["memo"]; exists {
		value, err := decodeRawValue(raw)
		if err != nil {
			return nil, "memo is invalid", false
		}
		if !isNull(value) {
			text, ok := asString(value)
			if !ok {
				return nil, "memo must be a string or null", false
			}
			if stringLength(text) > 200 {
				return nil, "memo must be at most 200 characters", false
			}
			payload["memo"] = text
		}
	}

	if raw, exists := body["source"]; exists {
		value, err := decodeRawValue(raw)
		if err != nil || isNull(value) {
			return nil, "source must be manual or csv", false
		}
		text, ok := asString(value)
		if !ok || !validTransactionSource(text) {
			return nil, "source must be manual or csv", false
		}
		payload["source"] = text
	}

	return payload, "", true
}

func parseTransactionUpdate(body map[string]json.RawMessage) (map[string]any, string, bool) {
	payload := map[string]any{}

	if raw, exists := body["category_id"]; exists {
		value, err := decodeRawValue(raw)
		if err != nil {
			return nil, "category_id is invalid", false
		}
		if isNull(value) {
			payload["category_id"] = nil
		} else {
			text, ok := asString(value)
			if !ok {
				return nil, "category_id must be a string or null", false
			}
			payload["category_id"] = text
		}
	}

	if raw, exists := body["occurred_on"]; exists {
		value, err := decodeRawValue(raw)
		if err != nil {
			return nil, "occurred_on is invalid", false
		}
		if isNull(value) {
			payload["occurred_on"] = nil
		} else {
			text, ok := asString(value)
			if !ok || !validDate(text) {
				return nil, "occurred_on must be a valid date or null", false
			}
			payload["occurred_on"] = text
		}
	}

	if raw, exists := body["entry_type"]; exists {
		value, err := decodeRawValue(raw)
		if err != nil {
			return nil, "entry_type is invalid", false
		}
		if isNull(value) {
			payload["entry_type"] = nil
		} else {
			text, ok := asString(value)
			if !ok || !validEntryType(text) {
				return nil, "entry_type must be expense or income or null", false
			}
			payload["entry_type"] = text
		}
	}

	if raw, exists := body["amount"]; exists {
		value, err := decodeRawValue(raw)
		if err != nil {
			return nil, "amount is invalid", false
		}
		if isNull(value) {
			payload["amount"] = nil
		} else {
			amount, ok := asInt(value)
			if !ok || amount <= 0 {
				return nil, "amount must be a positive integer or null", false
			}
			payload["amount"] = amount
		}
	}

	if raw, exists := body["memo"]; exists {
		value, err := decodeRawValue(raw)
		if err != nil {
			return nil, "memo is invalid", false
		}
		if isNull(value) {
			payload["memo"] = nil
		} else {
			text, ok := asString(value)
			if !ok {
				return nil, "memo must be a string or null", false
			}
			if stringLength(text) > 200 {
				return nil, "memo must be at most 200 characters", false
			}
			payload["memo"] = text
		}
	}

	if raw, exists := body["source"]; exists {
		value, err := decodeRawValue(raw)
		if err != nil {
			return nil, "source is invalid", false
		}
		if isNull(value) {
			payload["source"] = nil
		} else {
			text, ok := asString(value)
			if !ok || !validTransactionSource(text) {
				return nil, "source must be manual or csv or null", false
			}
			payload["source"] = text
		}
	}

	return payload, "", true
}

func requiredStringField(body map[string]json.RawMessage, key, detail string) (string, string, bool) {
	raw, exists := body[key]
	if !exists {
		return "", detail, false
	}
	value, err := decodeRawValue(raw)
	if err != nil || isNull(value) {
		return "", detail, false
	}
	text, ok := asString(value)
	if !ok {
		return "", key + " must be a string", false
	}
	return text, "", true
}

func requiredDateField(body map[string]json.RawMessage, key string) (string, string, bool) {
	text, detail, ok := requiredStringField(body, key, key+" is required")
	if !ok {
		return "", detail, false
	}
	if !validDate(text) {
		return "", key + " must be a valid date", false
	}
	return text, "", true
}

func requiredPositiveAmount(body map[string]json.RawMessage) (int, string, bool) {
	raw, exists := body["amount"]
	if !exists {
		return 0, "amount is required", false
	}
	value, err := decodeRawValue(raw)
	if err != nil || isNull(value) {
		return 0, "amount is required", false
	}
	amount, ok := asInt(value)
	if !ok || amount <= 0 {
		return 0, "amount must be a positive integer", false
	}
	return amount, "", true
}
