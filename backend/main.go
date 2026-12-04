package main

import (
	"log"
	"net/http"

	"be/internal/api"
	"be/internal/config"
)

func main() {
	cfg := config.Load()
	server := api.NewServer(cfg)

	address := cfg.Host + ":" + cfg.Port
	log.Printf("Personal Finance API starting on http://%s", address)
	if err := http.ListenAndServe(address, server.Router()); err != nil {
		log.Fatalf("server failed: %v", err)
	}
}
