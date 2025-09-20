package middleware

import (
	"encoding/json"
	"net"
	"net/http"
	"strings"
	"sync"
	"time"
)

// RateLimiter implements a token bucket rate limiter
type RateLimiter struct {
	mu       sync.RWMutex
	buckets  map[string]*bucket
	rate     int           // requests per window
	window   time.Duration // time window
	cleanup  time.Duration // cleanup interval
}

type bucket struct {
	tokens   int
	lastSeen time.Time
}

// NewRateLimiter creates a new rate limiter
func NewRateLimiter(rate int, window time.Duration) *RateLimiter {
	rl := &RateLimiter{
		buckets: make(map[string]*bucket),
		rate:    rate,
		window:  window,
		cleanup: window * 2,
	}
	
	// Start cleanup goroutine
	go rl.cleanupExpiredBuckets()
	
	return rl
}

// Allow checks if a request from the given IP is allowed
func (rl *RateLimiter) Allow(ip string) bool {
	rl.mu.Lock()
	defer rl.mu.Unlock()
	
	now := time.Now()
	
	// Get or create bucket for this IP
	b, exists := rl.buckets[ip]
	if !exists {
		b = &bucket{
			tokens:   rl.rate - 1, // Consume one token for this request
			lastSeen: now,
		}
		rl.buckets[ip] = b
		return true
	}
	
	// Calculate tokens to add based on time elapsed
	elapsed := now.Sub(b.lastSeen)
	tokensToAdd := int(elapsed / rl.window * time.Duration(rl.rate))
	
	// Add tokens up to the rate limit
	b.tokens += tokensToAdd
	if b.tokens > rl.rate {
		b.tokens = rl.rate
	}
	
	b.lastSeen = now
	
	// Check if we have tokens available
	if b.tokens > 0 {
		b.tokens--
		return true
	}
	
	return false
}

// cleanupExpiredBuckets removes old buckets to prevent memory leaks
func (rl *RateLimiter) cleanupExpiredBuckets() {
	ticker := time.NewTicker(rl.cleanup)
	defer ticker.Stop()
	
	for range ticker.C {
		rl.mu.Lock()
		now := time.Now()
		for ip, bucket := range rl.buckets {
			if now.Sub(bucket.lastSeen) > rl.cleanup {
				delete(rl.buckets, ip)
			}
		}
		rl.mu.Unlock()
	}
}

// AuthRateLimitMiddleware creates rate limiting middleware for authentication endpoints
func AuthRateLimitMiddleware(rateLimiter *RateLimiter) func(http.HandlerFunc) http.HandlerFunc {
	return func(next http.HandlerFunc) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			// Get client IP
			ip := getClientIP(r)
			
			// Check rate limit
			if !rateLimiter.Allow(ip) {
				writeRateLimitErrorResponse(w, "Too many requests. Please try again later.", http.StatusTooManyRequests)
				return
			}
			
			next.ServeHTTP(w, r)
		}
	}
}

// GeneralRateLimitMiddleware creates rate limiting middleware for general endpoints
func GeneralRateLimitMiddleware(rateLimiter *RateLimiter) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			// Get client IP
			ip := getClientIP(r)
			
			// Check rate limit
			if !rateLimiter.Allow(ip) {
				writeRateLimitErrorResponse(w, "Too many requests. Please try again later.", http.StatusTooManyRequests)
				return
			}
			
			next.ServeHTTP(w, r)
		})
	}
}

// getClientIP extracts the real client IP from the request
func getClientIP(r *http.Request) string {
	// Check X-Forwarded-For header (for proxies)
	xff := r.Header.Get("X-Forwarded-For")
	if xff != "" {
		// Take the first IP in the chain
		ips := strings.Split(xff, ",")
		if len(ips) > 0 {
			ip := strings.TrimSpace(ips[0])
			if net.ParseIP(ip) != nil {
				return ip
			}
		}
	}
	
	// Check X-Real-IP header (for nginx)
	xri := r.Header.Get("X-Real-IP")
	if xri != "" {
		if net.ParseIP(xri) != nil {
			return xri
		}
	}
	
	// Fall back to RemoteAddr
	ip, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	
	return ip
}

func writeRateLimitErrorResponse(w http.ResponseWriter, message string, statusCode int) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Retry-After", "60") // Suggest retry after 60 seconds
	w.WriteHeader(statusCode)
	
	errorResponse := map[string]interface{}{
		"error":   "rate_limit_exceeded",
		"message": message,
		"code":    statusCode,
	}
	
	json.NewEncoder(w).Encode(errorResponse)
}