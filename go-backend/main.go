package main

import (
	"log"
	"net/http"

	"github.com/joho/godotenv"
)

func main() {
	// Load environment variables from .env file
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found, relying on system environment variables")
	}

	// Initialize Firebase

	if err := InitFirebase(); err != nil {
		log.Fatalf("Failed to initialize Firebase: %v", err)
	}

	mux := http.NewServeMux()

	// Routes
	mux.HandleFunc("/update-role", withCORS(UpdateRoleHandler))
	mux.HandleFunc("/users", withCORS(GetUsersHandler))
	mux.HandleFunc("/create-user", withCORS(CreateUserHandler))
	mux.HandleFunc("/audit-logs", withCORS(GetAuditLogsHandler))
	mux.HandleFunc("/health", withCORS(HealthHandler))

	log.Println("Server started on :8080")
	if err := http.ListenAndServe(":8080", mux); err != nil {
		log.Fatalf("Server failed: %v", err)
	}
}

// withCORS wraps a handler with CORS headers
func withCORS(h http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		h(w, r)
	}
}
