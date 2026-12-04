package api

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"be/internal/config"
	"be/internal/supabase"
)

type Server struct {
	config   config.Config
	supabase *supabase.Client
}

func NewServer(cfg config.Config) *Server {
	return &Server{
		config:   cfg,
		supabase: supabase.New(cfg.SupabaseURL, cfg.SupabasePublishableKey),
	}
}

func (s *Server) Router() *gin.Engine {
	router := gin.New()
	router.Use(gin.Logger(), gin.Recovery(), s.corsMiddleware())

	router.GET("/health", s.healthCheck)
	router.POST("/auth/token", s.getAccessToken)
	router.POST("/auth/refresh", s.refreshAccessToken)

	auth := s.requireAuth()
	router.GET("/auth/me", auth, s.getCurrentUser)
	router.GET("/categories", auth, s.getCategories)
	router.POST("/categories", auth, s.createCategory)
	router.PATCH("/categories/:category_id", auth, s.updateCategory)
	router.DELETE("/categories/:category_id", auth, s.deleteCategory)
	router.GET("/transactions", auth, s.getTransactions)
	router.POST("/transactions", auth, s.createTransaction)
	router.PATCH("/transactions/:transaction_id", auth, s.updateTransaction)
	router.DELETE("/transactions/:transaction_id", auth, s.deleteTransaction)
	router.GET("/summary/monthly", auth, s.getMonthlySummary)

	return router
}

func (s *Server) healthCheck(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{"status": "ok"})
}

func (s *Server) corsMiddleware() gin.HandlerFunc {
	allowedOrigins := make(map[string]struct{}, len(s.config.FrontendOrigins))
	for _, origin := range s.config.FrontendOrigins {
		allowedOrigins[origin] = struct{}{}
	}

	return func(c *gin.Context) {
		origin := c.GetHeader("Origin")
		if _, ok := allowedOrigins[origin]; ok {
			c.Header("Access-Control-Allow-Origin", origin)
			c.Header("Vary", "Origin")
			c.Header("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE")
			c.Header("Access-Control-Allow-Headers", "Authorization, Content-Type")
			c.Header("Access-Control-Max-Age", "600")
		}

		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}
		c.Next()
	}
}

func (s *Server) requireAuth() gin.HandlerFunc {
	return func(c *gin.Context) {
		accessToken, ok := bearerToken(c)
		if !ok {
			return
		}
		if !s.config.SupabaseConfigured() {
			abortWithDetail(c, http.StatusInternalServerError, "Supabase is not configured")
			return
		}

		user, err := s.supabase.GetUser(c.Request.Context(), accessToken)
		if err != nil {
			status, detail := mapGetUserError(err)
			abortWithDetail(c, status, detail)
			return
		}
		userID, ok := user["id"].(string)
		if !ok || userID == "" {
			abortWithDetail(c, http.StatusUnauthorized, "Invalid or expired access token")
			return
		}

		c.Set(authContextKey, authContext{UserID: userID, AccessToken: accessToken})
		c.Next()
	}
}

func mapGetUserError(err error) (int, string) {
	if apiErr, ok := err.(*supabase.APIError); ok {
		switch apiErr.StatusCode {
		case http.StatusBadRequest, http.StatusUnauthorized:
			return http.StatusUnauthorized, "Invalid or expired access token"
		case http.StatusTooManyRequests:
			return http.StatusTooManyRequests, "Too many authentication attempts"
		default:
			return http.StatusBadGateway, "Supabase authentication failed"
		}
	}
	return http.StatusBadGateway, "Supabase authentication failed"
}
