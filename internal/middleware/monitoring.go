package middleware

import (
	"encoding/json"
	"net/http"
	"sync"
	"time"
)

// Metrics holds basic monitoring data
type Metrics struct {
	mu              sync.RWMutex
	RequestCount    int64
	ErrorCount      int64
	TotalDuration   time.Duration
	AverageDuration time.Duration
}

var globalMetrics = &Metrics{}

// MonitoringMiddleware tracks basic request metrics
func MonitoringMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		
		// Create a response writer wrapper to capture status code
		wrapped := &responseWriter{
			ResponseWriter: w,
			statusCode:     http.StatusOK,
		}
		
		// Call the next handler
		next.ServeHTTP(wrapped, r)
		
		// Update metrics
		duration := time.Since(start)
		globalMetrics.mu.Lock()
		globalMetrics.RequestCount++
		globalMetrics.TotalDuration += duration
		globalMetrics.AverageDuration = time.Duration(int64(globalMetrics.TotalDuration) / globalMetrics.RequestCount)
		
		if wrapped.statusCode >= 400 {
			globalMetrics.ErrorCount++
		}
		globalMetrics.mu.Unlock()
	})
}

// GetMetrics returns a copy of current metrics
func GetMetrics() Metrics {
	globalMetrics.mu.RLock()
	defer globalMetrics.mu.RUnlock()
	return *globalMetrics
}

// MetricsHandler provides an HTTP endpoint for metrics
func MetricsHandler(w http.ResponseWriter, r *http.Request) {
	metrics := GetMetrics()
	
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	
	response := map[string]interface{}{
		"request_count":    metrics.RequestCount,
		"error_count":      metrics.ErrorCount,
		"average_duration": metrics.AverageDuration.String(),
		"uptime":          time.Since(startTime).String(),
	}
	
	json.NewEncoder(w).Encode(response)
}

var startTime = time.Now()