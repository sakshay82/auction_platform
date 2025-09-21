package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"simple-auction-platform/internal/database"
	"simple-auction-platform/internal/handlers"
	"simple-auction-platform/internal/middleware"
	"simple-auction-platform/internal/services"

	"github.com/gorilla/mux"
	"github.com/joho/godotenv"
)

func main() {
	// Load environment variables from .env file
	if err := godotenv.Load(); err != nil {
		log.Println("Warning: No .env file found or error loading .env file:", err)
	}

	// Initialize database connection
	db, err := database.Connect()
	if err != nil {
		log.Fatal("Failed to connect to database:", err)
	}
	defer db.Close()

	// Run database migrations
	if err := database.RunMigrations(db); err != nil {
		log.Fatal("Failed to run migrations:", err)
	}

	// Get JWT secret from environment or use default
	jwtSecret := os.Getenv("JWT_SECRET")
	if jwtSecret == "" {
		jwtSecret = "your-secret-key-change-in-production"
		log.Println("Warning: Using default JWT secret. Set JWT_SECRET environment variable in production.")
	}

	// Initialize services
	authService := services.NewAuthService(jwtSecret)

	// Initialize handlers
	authHandler := handlers.NewAuthHandler(db, authService)
	itemHandler := handlers.NewItemHandler(db)
	bidHandler := handlers.NewBidHandler(db)

	// Setup rate limiters (temporarily disabled for testing)
	authRateLimiter := middleware.NewRateLimiter(5, time.Minute)      // 5 requests per minute for auth
	// generalRateLimiter := middleware.NewRateLimiter(100, time.Minute) // 100 requests per minute for general

	// Setup router
	router := mux.NewRouter()
	
	// Apply middleware in order: CORS first, then others
	router.Use(middleware.CORSMiddleware)
	router.Use(middleware.LoggingMiddleware)
	router.Use(middleware.MonitoringMiddleware)
	// Temporarily disable security middleware for testing
	// router.Use(middleware.SecurityMiddleware)
	// router.Use(middleware.GeneralRateLimitMiddleware(generalRateLimiter))

	// Health check endpoint
	router.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		w.Write([]byte(`{"status":"healthy","service":"simple-auction-platform"}`))
	}).Methods("GET")

	// Metrics endpoint
	router.HandleFunc("/metrics", middleware.MetricsHandler).Methods("GET")

	// API routes
	api := router.PathPrefix("/api").Subrouter()

	// Auth routes (public) with additional rate limiting
	api.HandleFunc("/users/register", middleware.AuthRateLimitMiddleware(authRateLimiter)(authHandler.Register)).Methods("POST", "OPTIONS")
	api.HandleFunc("/users/login", middleware.AuthRateLimitMiddleware(authRateLimiter)(authHandler.Login)).Methods("POST", "OPTIONS")
	
	// User profile route (protected)
	api.HandleFunc("/users/me", middleware.AuthMiddleware(authService)(authHandler.GetCurrentUser)).Methods("GET", "OPTIONS")

	// Item routes (mixed public/protected)
	api.HandleFunc("/items", itemHandler.GetItems).Methods("GET", "OPTIONS")
	api.HandleFunc("/items/{itemId}", itemHandler.GetItem).Methods("GET", "OPTIONS")
	api.HandleFunc("/items", middleware.AuthMiddleware(authService)(itemHandler.CreateItem)).Methods("POST", "OPTIONS")

	// Bid routes (mixed public/protected)
	api.HandleFunc("/items/{itemId}/bid", middleware.AuthMiddleware(authService)(bidHandler.PlaceBid)).Methods("POST", "OPTIONS")
	api.HandleFunc("/items/{itemId}/bids", bidHandler.GetBids).Methods("GET", "OPTIONS")

	// Server configuration
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	readTimeout := 15 * time.Second
	writeTimeout := 15 * time.Second
	idleTimeout := 60 * time.Second

	server := &http.Server{
		Addr:         ":" + port,
		Handler:      router,
		ReadTimeout:  readTimeout,
		WriteTimeout: writeTimeout,
		IdleTimeout:  idleTimeout,
	}

	// Start server in a goroutine
	go func() {
		log.Printf("Server starting on port %s", port)
		log.Printf("Health check available at: http://localhost:%s/health", port)
		log.Printf("Metrics available at: http://localhost:%s/metrics", port)
		
		if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("Server failed to start: %v", err)
		}
	}()

	// Setup graceful shutdown
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	
	// Wait for interrupt signal
	<-quit
	log.Println("Server is shutting down...")

	// Create a deadline for shutdown
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	// Attempt graceful shutdown
	if err := server.Shutdown(ctx); err != nil {
		log.Fatalf("Server forced to shutdown: %v", err)
	}

	log.Println("Server exited gracefully")
}