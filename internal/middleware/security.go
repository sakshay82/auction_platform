package middleware

import (
	"encoding/json"
	"html"
	"net/http"
	"regexp"
	"strings"
)

// SecurityMiddleware provides input sanitization and security headers
func SecurityMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Add security headers
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("X-XSS-Protection", "1; mode=block")
		w.Header().Set("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
		w.Header().Set("Content-Security-Policy", "default-src 'self'")
		w.Header().Set("Referrer-Policy", "strict-origin-when-cross-origin")

		// Validate request size (max 1MB)
		if r.ContentLength > 1024*1024 {
			writeSecurityErrorResponse(w, "Request body too large", http.StatusRequestEntityTooLarge)
			return
		}

		// Validate Content-Type for POST/PUT requests
		if r.Method == "POST" || r.Method == "PUT" {
			contentType := r.Header.Get("Content-Type")
			if contentType != "" && !strings.HasPrefix(contentType, "application/json") {
				writeSecurityErrorResponse(w, "Invalid content type", http.StatusUnsupportedMediaType)
				return
			}
		}

		// Validate User-Agent (basic bot detection)
		userAgent := r.Header.Get("User-Agent")
		if userAgent == "" || isSuspiciousUserAgent(userAgent) {
			writeSecurityErrorResponse(w, "Invalid user agent", http.StatusBadRequest)
			return
		}

		// Sanitize URL path
		if containsSuspiciousPatterns(r.URL.Path) {
			writeSecurityErrorResponse(w, "Invalid request path", http.StatusBadRequest)
			return
		}

		next.ServeHTTP(w, r)
	})
}

// InputSanitizer provides utilities for sanitizing input data
type InputSanitizer struct{}

// SanitizeString removes potentially dangerous characters and HTML
func (s *InputSanitizer) SanitizeString(input string) string {
	// Trim whitespace
	sanitized := strings.TrimSpace(input)
	
	// Escape HTML entities
	sanitized = html.EscapeString(sanitized)
	
	// Remove null bytes
	sanitized = strings.ReplaceAll(sanitized, "\x00", "")
	
	// Remove control characters except newlines and tabs
	var result strings.Builder
	for _, r := range sanitized {
		if r >= 32 || r == '\n' || r == '\t' {
			result.WriteRune(r)
		}
	}
	
	return result.String()
}

// SanitizeEmail normalizes and validates email format
func (s *InputSanitizer) SanitizeEmail(email string) string {
	// Convert to lowercase and trim
	sanitized := strings.ToLower(strings.TrimSpace(email))
	
	// Remove any HTML encoding
	sanitized = html.UnescapeString(sanitized)
	
	// Basic email format validation
	emailRegex := regexp.MustCompile(`^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$`)
	if !emailRegex.MatchString(sanitized) {
		return ""
	}
	
	return sanitized
}

// ValidateJSONStructure validates that JSON doesn't contain suspicious patterns
func (s *InputSanitizer) ValidateJSONStructure(data []byte) error {
	// Check for excessively nested JSON (potential DoS)
	var obj interface{}
	if err := json.Unmarshal(data, &obj); err != nil {
		return err
	}
	
	// Check nesting depth
	if getJSONDepth(obj) > 10 {
		return &SecurityError{Message: "JSON structure too deeply nested"}
	}
	
	return nil
}

// SecurityError represents a security-related error
type SecurityError struct {
	Message string
}

func (e *SecurityError) Error() string {
	return e.Message
}

// Helper functions

func isSuspiciousUserAgent(userAgent string) bool {
	suspiciousPatterns := []string{
		"sqlmap",
		"nikto",
		"nmap",
		"masscan",
		"curl/7.0", // Very old curl versions
		"python-requests/0", // Suspicious requests
	}
	
	userAgentLower := strings.ToLower(userAgent)
	for _, pattern := range suspiciousPatterns {
		if strings.Contains(userAgentLower, pattern) {
			return true
		}
	}
	
	return false
}

func containsSuspiciousPatterns(path string) bool {
	suspiciousPatterns := []string{
		"../",
		"..\\",
		"/etc/passwd",
		"/proc/",
		"<script",
		"javascript:",
		"vbscript:",
		"onload=",
		"onerror=",
		"eval(",
		"union select",
		"drop table",
		"insert into",
		"delete from",
	}
	
	pathLower := strings.ToLower(path)
	for _, pattern := range suspiciousPatterns {
		if strings.Contains(pathLower, pattern) {
			return true
		}
	}
	
	return false
}

func getJSONDepth(obj interface{}) int {
	switch v := obj.(type) {
	case map[string]interface{}:
		maxDepth := 0
		for _, value := range v {
			depth := getJSONDepth(value)
			if depth > maxDepth {
				maxDepth = depth
			}
		}
		return maxDepth + 1
	case []interface{}:
		maxDepth := 0
		for _, value := range v {
			depth := getJSONDepth(value)
			if depth > maxDepth {
				maxDepth = depth
			}
		}
		return maxDepth + 1
	default:
		return 1
	}
}

func writeSecurityErrorResponse(w http.ResponseWriter, message string, statusCode int) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(statusCode)
	
	errorResponse := map[string]interface{}{
		"error":   "security_error",
		"message": message,
		"code":    statusCode,
	}
	
	json.NewEncoder(w).Encode(errorResponse)
}