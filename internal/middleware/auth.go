package middleware

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"

	"simple-auction-platform/internal/services"
)

// UserIDKey is the context key for user ID
type UserIDKey string

const UserIDContextKey UserIDKey = "userID"

// AuthMiddleware validates JWT tokens for protected routes
func AuthMiddleware(authService *services.AuthService) func(http.HandlerFunc) http.HandlerFunc {
	return func(next http.HandlerFunc) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			// Get the Authorization header
			authHeader := r.Header.Get("Authorization")
			if authHeader == "" {
				writeErrorResponse(w, "Authorization header required", http.StatusUnauthorized)
				return
			}

			// Check if the header starts with "Bearer "
			if !strings.HasPrefix(authHeader, "Bearer ") {
				writeErrorResponse(w, "Invalid authorization header format", http.StatusUnauthorized)
				return
			}

			// Extract the token
			tokenString := strings.TrimPrefix(authHeader, "Bearer ")
			if tokenString == "" {
				writeErrorResponse(w, "Token required", http.StatusUnauthorized)
				return
			}

			// Validate the JWT token
			userID, err := authService.ValidateJWT(tokenString)
			if err != nil {
				writeErrorResponse(w, "Invalid or expired token", http.StatusUnauthorized)
				return
			}

			// Add user ID to request context
			ctx := context.WithValue(r.Context(), UserIDContextKey, userID)
			r = r.WithContext(ctx)

			// Call the next handler
			next.ServeHTTP(w, r)
		}
	}
}

// GetUserIDFromContext extracts the user ID from the request context
func GetUserIDFromContext(ctx context.Context) (int, bool) {
	userID, ok := ctx.Value(UserIDContextKey).(int)
	return userID, ok
}

// RequireAuth is a helper function that extracts user ID from context and handles errors
func RequireAuth(w http.ResponseWriter, r *http.Request) (int, bool) {
	userID, ok := GetUserIDFromContext(r.Context())
	if !ok {
		writeErrorResponse(w, "User not authenticated", http.StatusUnauthorized)
		return 0, false
	}
	return userID, true
}

// writeErrorResponse writes a JSON error response
func writeErrorResponse(w http.ResponseWriter, message string, statusCode int) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(statusCode)
	
	errorResponse := map[string]interface{}{
		"error":   "authentication_error",
		"message": message,
		"code":    statusCode,
	}
	
	json.NewEncoder(w).Encode(errorResponse)
}