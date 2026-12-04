package api

import (
	"net/http"
	"net/url"

	"github.com/gin-gonic/gin"
)

func (s *Server) getMonthlySummary(c *gin.Context) {
	auth, ok := authenticated(c)
	if !ok {
		internalError(c)
		return
	}

	fromMonth := c.Query("from_month")
	toMonth := c.Query("to_month")
	if !validYearMonth(fromMonth) {
		validationError(c, "from_month must be in YYYY-MM format")
		return
	}
	if !validYearMonth(toMonth) {
		validationError(c, "to_month must be in YYYY-MM format")
		return
	}

	start, err := monthStart(fromMonth)
	if err != nil {
		internalError(c)
		return
	}
	toExclusive, err := nextMonthStart(toMonth)
	if err != nil {
		internalError(c)
		return
	}

	filters := url.Values{}
	filters.Set("user_id", "eq."+auth.UserID)
	filters.Add("year_month", "gte."+start)
	filters.Add("year_month", "lt."+toExclusive)
	filters.Set("order", "year_month.asc")

	rows, err := s.supabase.Select(c.Request.Context(), "category_monthly_totals", "*", filters, auth.AccessToken)
	if err != nil {
		internalError(c)
		return
	}
	c.JSON(http.StatusOK, rows)
}
