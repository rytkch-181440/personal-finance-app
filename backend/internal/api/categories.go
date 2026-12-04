package api

import (
	"encoding/json"
	"net/http"
	"net/url"
	"strings"

	"github.com/gin-gonic/gin"

	"be/internal/supabase"
)

func (s *Server) getCategories(c *gin.Context) {
	auth, ok := authenticated(c)
	if !ok {
		internalError(c)
		return
	}

	rows, err := s.listCategories(c, auth)
	if err != nil {
		internalError(c)
		return
	}
	c.JSON(http.StatusOK, rows)
}

func (s *Server) listCategories(c *gin.Context, auth authContext) ([]map[string]any, error) {
	filters := url.Values{}
	filters.Set("user_id", "eq."+auth.UserID)
	filters.Set("order", "sort_order.asc,name.asc")
	return s.supabase.Select(c.Request.Context(), "categories", "*", filters, auth.AccessToken)
}

func (s *Server) createCategory(c *gin.Context) {
	auth, ok := authenticated(c)
	if !ok {
		internalError(c)
		return
	}
	body, ok := readJSONMap(c)
	if !ok {
		return
	}

	payload, detail, valid := parseCategoryCreate(body, auth.UserID)
	if !valid {
		validationError(c, detail)
		return
	}

	parentID, hasParent := payload["parent_id"].(string)
	if hasParent {
		parent, err := s.getParentCategory(c, auth, parentID)
		if err != nil {
			if apiErr, ok := err.(*supabase.APIError); ok && apiErr.StatusCode == http.StatusNotFound {
				abortWithDetail(c, http.StatusNotFound, "Parent category not found")
				return
			}
			internalError(c)
			return
		}
		if parent.ParentID != nil {
			abortWithDetail(c, http.StatusBadRequest, "Parent must be a top-level category")
			return
		}
		if parent.Type != payload["type"] {
			abortWithDetail(c, http.StatusBadRequest, "Category type must match parent type")
			return
		}
	}

	rows, err := s.supabase.Insert(c.Request.Context(), "categories", []map[string]any{payload}, auth.AccessToken)
	if err != nil {
		if isDuplicateCategoryError(err) {
			abortWithDetail(c, http.StatusConflict, "Category name already exists")
			return
		}
		if _, ok := err.(*supabase.APIError); ok {
			abortWithDetail(c, http.StatusBadRequest, "Failed to create category")
			return
		}
		internalError(c)
		return
	}
	if len(rows) == 0 {
		internalError(c)
		return
	}
	c.JSON(http.StatusCreated, rows[0])
}

type parentCategory struct {
	ID       string
	UserID   string
	Type     string
	ParentID *string
}

func (s *Server) getParentCategory(c *gin.Context, auth authContext, parentID string) (parentCategory, error) {
	filters := url.Values{}
	filters.Set("id", "eq."+parentID)
	filters.Set("user_id", "eq."+auth.UserID)
	rows, err := s.supabase.Select(c.Request.Context(), "categories", "id,user_id,type,parent_id", filters, auth.AccessToken)
	if err != nil {
		return parentCategory{}, err
	}
	if len(rows) == 0 {
		return parentCategory{}, &supabase.APIError{StatusCode: http.StatusNotFound, Message: "Parent category not found"}
	}
	row := rows[0]
	return parentCategory{
		ID:       stringValue(row["id"]),
		UserID:   stringValue(row["user_id"]),
		Type:     stringValue(row["type"]),
		ParentID: nullableString(row["parent_id"]),
	}, nil
}

func (s *Server) updateCategory(c *gin.Context) {
	auth, ok := authenticated(c)
	if !ok {
		internalError(c)
		return
	}
	body, ok := readJSONMap(c)
	if !ok {
		return
	}

	payload, detail, valid := parseCategoryUpdate(body)
	if !valid {
		validationError(c, detail)
		return
	}
	if len(payload) == 0 {
		abortWithDetail(c, http.StatusBadRequest, "No fields to update")
		return
	}

	filters := url.Values{}
	filters.Set("id", "eq."+c.Param("category_id"))
	filters.Set("user_id", "eq."+auth.UserID)
	rows, err := s.supabase.Update(c.Request.Context(), "categories", filters, payload, auth.AccessToken)
	if err != nil {
		if isDuplicateCategoryError(err) {
			abortWithDetail(c, http.StatusConflict, "Category name already exists")
			return
		}
		if _, ok := err.(*supabase.APIError); ok {
			abortWithDetail(c, http.StatusBadRequest, "Failed to update category")
			return
		}
		internalError(c)
		return
	}
	if len(rows) == 0 {
		abortWithDetail(c, http.StatusNotFound, "Category not found")
		return
	}
	c.JSON(http.StatusOK, rows[0])
}

func (s *Server) deleteCategory(c *gin.Context) {
	auth, ok := authenticated(c)
	if !ok {
		internalError(c)
		return
	}

	filters := url.Values{}
	filters.Set("id", "eq."+c.Param("category_id"))
	filters.Set("user_id", "eq."+auth.UserID)
	rows, err := s.supabase.Delete(c.Request.Context(), "categories", filters, auth.AccessToken)
	if err != nil {
		if _, ok := err.(*supabase.APIError); ok {
			abortWithDetail(c, http.StatusConflict, "Category is in use by transactions or has children")
			return
		}
		internalError(c)
		return
	}
	if len(rows) == 0 {
		abortWithDetail(c, http.StatusNotFound, "Category not found")
		return
	}
	c.Status(http.StatusNoContent)
}

func parseCategoryCreate(body map[string]json.RawMessage, userID string) (map[string]any, string, bool) {
	payload := map[string]any{
		"user_id":    userID,
		"parent_id":  nil,
		"icon":       nil,
		"sort_order": 0,
	}

	entryType, detail, ok := requiredEntryType(body, "type")
	if !ok {
		return nil, detail, false
	}
	payload["type"] = entryType

	name, detail, ok := requiredName(body)
	if !ok {
		return nil, detail, false
	}
	payload["name"] = name

	if raw, exists := body["parent_id"]; exists {
		value, err := decodeRawValue(raw)
		if err != nil || (!isNull(value) && !isString(value)) {
			return nil, "parent_id must be a string or null", false
		}
		if text, ok := asString(value); ok {
			payload["parent_id"] = text
		}
	}

	if raw, exists := body["icon"]; exists {
		value, err := decodeRawValue(raw)
		if err != nil {
			return nil, "icon is invalid", false
		}
		if !isNull(value) {
			text, ok := asString(value)
			if !ok {
				return nil, "icon must be a string or null", false
			}
			if stringLength(text) > 50 {
				return nil, "icon must be at most 50 characters", false
			}
			payload["icon"] = text
		}
	}

	if raw, exists := body["sort_order"]; exists {
		value, err := decodeRawValue(raw)
		if err != nil || isNull(value) {
			return nil, "sort_order must be an integer", false
		}
		number, ok := asInt(value)
		if !ok {
			return nil, "sort_order must be an integer", false
		}
		payload["sort_order"] = number
	}

	return payload, "", true
}

func parseCategoryUpdate(body map[string]json.RawMessage) (map[string]any, string, bool) {
	payload := map[string]any{}

	if raw, exists := body["name"]; exists {
		value, err := decodeRawValue(raw)
		if err != nil {
			return nil, "name is invalid", false
		}
		if isNull(value) {
			payload["name"] = nil
		} else {
			text, ok := asString(value)
			if !ok {
				return nil, "name must be a string or null", false
			}
			if stringLength(text) < 1 || stringLength(text) > 50 {
				return nil, "name must be between 1 and 50 characters", false
			}
			payload["name"] = text
		}
	}

	if raw, exists := body["icon"]; exists {
		value, err := decodeRawValue(raw)
		if err != nil {
			return nil, "icon is invalid", false
		}
		if isNull(value) {
			payload["icon"] = nil
		} else {
			text, ok := asString(value)
			if !ok {
				return nil, "icon must be a string or null", false
			}
			if stringLength(text) > 50 {
				return nil, "icon must be at most 50 characters", false
			}
			payload["icon"] = text
		}
	}

	if raw, exists := body["sort_order"]; exists {
		value, err := decodeRawValue(raw)
		if err != nil {
			return nil, "sort_order is invalid", false
		}
		if isNull(value) {
			payload["sort_order"] = nil
		} else {
			number, ok := asInt(value)
			if !ok {
				return nil, "sort_order must be an integer or null", false
			}
			payload["sort_order"] = number
		}
	}

	return payload, "", true
}

func requiredEntryType(body map[string]json.RawMessage, key string) (string, string, bool) {
	raw, exists := body[key]
	if !exists {
		return "", key + " is required", false
	}
	value, err := decodeRawValue(raw)
	if err != nil || isNull(value) {
		return "", key + " is required", false
	}
	text, ok := asString(value)
	if !ok || !validEntryType(text) {
		return "", key + " must be expense or income", false
	}
	return text, "", true
}

func requiredName(body map[string]json.RawMessage) (string, string, bool) {
	raw, exists := body["name"]
	if !exists {
		return "", "name is required", false
	}
	value, err := decodeRawValue(raw)
	if err != nil || isNull(value) {
		return "", "name is required", false
	}
	text, ok := asString(value)
	if !ok {
		return "", "name must be a string", false
	}
	if stringLength(text) < 1 || stringLength(text) > 50 {
		return "", "name must be between 1 and 50 characters", false
	}
	return text, "", true
}

func isString(value any) bool {
	_, ok := value.(string)
	return ok
}

func stringValue(value any) string {
	text, _ := value.(string)
	return text
}

func nullableString(value any) *string {
	if value == nil {
		return nil
	}
	text, ok := value.(string)
	if !ok {
		return nil
	}
	return &text
}

func isDuplicateCategoryError(err error) bool {
	apiErr, ok := err.(*supabase.APIError)
	if !ok {
		return false
	}
	message := strings.ToLower(apiErr.Message)
	return strings.Contains(message, "categories_unique_name") || strings.Contains(message, "duplicate")
}
