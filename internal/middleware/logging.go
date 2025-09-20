package middleware

import (
	"fmt"
	"log"
	"net/http"
	"os"
	"strings"
	"time"
)

// SecurityLogger handles security-related logging
type SecurityLogger struct {
	logger *log.Logger
}

// NewSecurityLogger creates a new security logger
func NewSecurityLogger() *SecurityLogger {
	return &SecurityLogger{
		logger: log.New(os.Stdout, "[SECURITY] ", log.LstdFlags|log.Lshortfile),
	}
}

// LogSecurityEvent logs security-related events
func (sl *SecurityLogger) LogSecurityEvent(eventType, message, clientIP, userAgent string, userID int) {
	logEntry := fmt.Sprintf("EVENT=%s IP=%s USER_ID=%d USER_AGENT=%s MESSAGE=%s",
		eventType, clientIP, userID, userAgent, message)
	sl.logger.Println(logEntry)
}

// LogAuthAttempt logs authentication attempts
func (sl *SecurityLogger) LogAuthAttempt(success bool, email, clientIP, userAgent string, userID int) {
	eventType := "AUTH_SUCCESS"
	if !success {
		eventType = "AUTH_FAILURE"
	}
	
	message := fmt.Sprintf("email=%s success=%t", email, success)
	sl.LogSecurityEvent(eventType, message, clientIP, userAgent, userID)
}

// LogRateLimitExceeded logs rate limit violations
func (sl *SecurityLogger) LogRateLimitExceeded(clientIP, endpoint, userAgent string) {
	message := fmt.Sprintf("endpoint=%s", endpoint)
	sl.LogSecurityEvent("RATE_LIMIT_EXCEEDED", message, clientIP, userAgent, 0)
}

// LogSuspiciousActivity logs suspicious activities
func (sl *SecurityLogger) LogSuspiciousActivity(activityType, details, clientIP, userAgent string, userID int) {
	message := fmt.Sprintf("activity=%s details=%s", activityType, details)
	sl.LogSecurityEvent("SUSPICIOUS_ACTIVITY", message, clientIP, userAgent, userID)
}

// Global security logger instance
var securityLogger = NewSecurityLogger()

// GetSecurityLogger returns the global security logger instance
func GetSecurityLogger() *SecurityLogger {
	return securityLogger
}

// LoggingMiddleware logs HTTP requests with method, path, status code, and duration
func LoggingMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		
		// Create a response writer wrapper to capture status code
		wrapped := &responseWriter{
			ResponseWriter: w,
			statusCode:     http.StatusOK,
		}
		
		// Call the next handler
		next.ServeHTTP(wrapped, r)
		
		// Log the request
		duration := time.Since(start)
		clientIP := getClientIP(r)
		
		// Standard request logging
		log.Printf(
			"%s %s %d %v %s",
			r.Method,
			r.RequestURI,
			wrapped.statusCode,
			duration,
			clientIP,
		)
		
		// Security logging for suspicious status codes
		if wrapped.statusCode >= 400 {
			userAgent := r.Header.Get("User-Agent")
			
			switch wrapped.statusCode {
			case 401:
				securityLogger.LogSecurityEvent("UNAUTHORIZED_ACCESS", 
					fmt.Sprintf("endpoint=%s", r.RequestURI), clientIP, userAgent, 0)
			case 403:
				securityLogger.LogSecurityEvent("FORBIDDEN_ACCESS", 
					fmt.Sprintf("endpoint=%s", r.RequestURI), clientIP, userAgent, 0)
			case 429:
				securityLogger.LogRateLimitExceeded(clientIP, r.RequestURI, userAgent)
			case 400:
				if strings.Contains(r.RequestURI, "/api/users/login") || 
				   strings.Contains(r.RequestURI, "/api/users/register") {
					securityLogger.LogSecurityEvent("INVALID_AUTH_REQUEST", 
						fmt.Sprintf("endpoint=%s", r.RequestURI), clientIP, userAgent, 0)
				}
			}
		}
	})
}

// responseWriter wraps http.ResponseWriter to capture status code
type responseWriter struct {
	http.ResponseWriter
	statusCode int
}

func (rw *responseWriter) WriteHeader(code int) {
	rw.statusCode = code
	rw.ResponseWriter.WriteHeader(code)
}