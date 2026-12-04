package config

import (
	"bufio"
	"os"
	"strings"
)

type Config struct {
	SupabaseURL            string
	SupabasePublishableKey string
	FrontendOrigins        []string
	Host                   string
	Port                   string
}

func Load() Config {
	loadDotEnv(".env")

	return Config{
		SupabaseURL:            strings.TrimSpace(os.Getenv("SUPABASE_URL")),
		SupabasePublishableKey: strings.TrimSpace(os.Getenv("SUPABASE_PUBLISHABLE_KEY")),
		FrontendOrigins:        parseOrigins(os.Getenv("FRONTEND_ORIGINS")),
		Host:                   envOr("HOST", "127.0.0.1"),
		Port:                   envOr("PORT", "8000"),
	}
}

func (c Config) SupabaseConfigured() bool {
	return c.SupabaseURL != "" && c.SupabasePublishableKey != ""
}

func envOr(key, fallback string) string {
	if value := strings.TrimSpace(os.Getenv(key)); value != "" {
		return value
	}
	return fallback
}

func parseOrigins(raw string) []string {
	if strings.TrimSpace(raw) == "" {
		raw = "http://localhost:3000,http://127.0.0.1:3000"
	}
	parts := strings.Split(raw, ",")
	origins := make([]string, 0, len(parts))
	for _, part := range parts {
		if origin := strings.TrimSpace(part); origin != "" {
			origins = append(origins, origin)
		}
	}
	return origins
}

// loadDotEnv は .env を簡易的に読み込み、既に設定済みの環境変数は上書きしない。
func loadDotEnv(path string) {
	file, err := os.Open(path)
	if err != nil {
		return
	}
	defer file.Close()

	scanner := bufio.NewScanner(file)
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		key, value, ok := strings.Cut(line, "=")
		if !ok {
			continue
		}
		key = strings.TrimSpace(key)
		value = strings.TrimSpace(value)
		value = strings.Trim(value, `"'`)
		if key == "" || os.Getenv(key) != "" {
			continue
		}
		_ = os.Setenv(key, value)
	}
}
