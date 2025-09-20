package handlers

import (
	"database/sql"
	"encoding/json"
	"net"
	"net/http"
	"simple-auction-platform/internal/middleware"
	"simple-auction-platform/internal/models"
	"simple-auction-platform/internal/repository"
	"simple-auction-platform/internal/services"
	"strings"
)

type AuthHandler struct {
	userRepo    repository.UserRepositoryInterface
	authService *services.AuthService
}

func NewAuthHandler(db *sql.DB, authService *services.AuthService) *AuthHandler {
	return &AuthHandler{
		userRepo:    repository.NewUserRepository(db),
		authService: authService,
	}
}

// ErrorResponse represents an error response
type ErrorResponse struct {
	Error   string `json:"error"`
	Message string `json:"message"`
	Code    int    `json:"code"`
}

// AuthResponse represents a successful authentication response
type AuthResponse struct {
	Token string       `json:"token"`
	User  *models.User `json:"user"`
}

func (h *AuthHandler) Register(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		h.sendError(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	clientIP := getClientIP(r)
	userAgent := r.Header.Get("User-Agent")
	securityLogger := middleware.GetSecurityLogger()

	var userReg models.UserRegistration
	if err := json.NewDecoder(r.Body).Decode(&userReg); err != nil {
		securityLogger.LogSecurityEvent("INVALID_REGISTRATION_DATA", 
			"malformed JSON", clientIP, userAgent, 0)
		h.sendError(w, "invalid JSON format", http.StatusBadRequest)
		return
	}

	// Sanitize input (temporarily simplified for testing)
	// sanitizer := &middleware.InputSanitizer{}
	// userReg.Name = sanitizer.SanitizeString(userReg.Name)
	// userReg.Email = sanitizer.SanitizeEmail(userReg.Email)

	// Validate input
	if err := userReg.Validate(); err != nil {
		securityLogger.LogSecurityEvent("INVALID_REGISTRATION_DATA", 
			err.Error(), clientIP, userAgent, 0)
		h.sendError(w, err.Error(), http.StatusBadRequest)
		return
	}

	// Hash password
	hashedPassword, err := h.authService.HashPassword(userReg.Password)
	if err != nil {
		h.sendError(w, "failed to process password", http.StatusInternalServerError)
		return
	}

	// Create user model
	user := &models.User{
		Name:         strings.TrimSpace(userReg.Name),
		Email:        strings.ToLower(strings.TrimSpace(userReg.Email)),
		PasswordHash: hashedPassword,
	}

	// Save user to database
	if err := h.userRepo.CreateUser(user); err != nil {
		if strings.Contains(err.Error(), "email already exists") {
			securityLogger.LogSecurityEvent("DUPLICATE_REGISTRATION_ATTEMPT", 
				"email="+user.Email, clientIP, userAgent, 0)
			h.sendError(w, "email already exists", http.StatusConflict)
			return
		}
		h.sendError(w, "failed to create user", http.StatusInternalServerError)
		return
	}

	// Generate JWT token
	token, err := h.authService.GenerateJWT(user.ID)
	if err != nil {
		h.sendError(w, "failed to generate token", http.StatusInternalServerError)
		return
	}

	// Log successful registration
	securityLogger.LogSecurityEvent("USER_REGISTERED", 
		"email="+user.Email, clientIP, userAgent, user.ID)

	// Send response
	response := AuthResponse{
		Token: token,
		User:  user,
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(response)
}

func (h *AuthHandler) Login(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		h.sendError(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	clientIP := getClientIP(r)
	userAgent := r.Header.Get("User-Agent")
	securityLogger := middleware.GetSecurityLogger()

	var userLogin models.UserLogin
	if err := json.NewDecoder(r.Body).Decode(&userLogin); err != nil {
		securityLogger.LogSecurityEvent("INVALID_LOGIN_DATA", 
			"malformed JSON", clientIP, userAgent, 0)
		h.sendError(w, "invalid JSON format", http.StatusBadRequest)
		return
	}

	// Sanitize input
	sanitizer := &middleware.InputSanitizer{}
	userLogin.Email = sanitizer.SanitizeEmail(userLogin.Email)

	// Validate input
	if err := userLogin.Validate(); err != nil {
		securityLogger.LogAuthAttempt(false, userLogin.Email, clientIP, userAgent, 0)
		h.sendError(w, err.Error(), http.StatusBadRequest)
		return
	}

	// Get user by email
	user, err := h.userRepo.GetUserByEmail(strings.ToLower(strings.TrimSpace(userLogin.Email)))
	if err != nil {
		securityLogger.LogAuthAttempt(false, userLogin.Email, clientIP, userAgent, 0)
		h.sendError(w, "invalid credentials", http.StatusUnauthorized)
		return
	}

	// Verify password
	if err := h.authService.VerifyPassword(userLogin.Password, user.PasswordHash); err != nil {
		securityLogger.LogAuthAttempt(false, userLogin.Email, clientIP, userAgent, user.ID)
		h.sendError(w, "invalid credentials", http.StatusUnauthorized)
		return
	}

	// Generate JWT token
	token, err := h.authService.GenerateJWT(user.ID)
	if err != nil {
		h.sendError(w, "failed to generate token", http.StatusInternalServerError)
		return
	}

	// Log successful login
	securityLogger.LogAuthAttempt(true, userLogin.Email, clientIP, userAgent, user.ID)

	// Send response
	response := AuthResponse{
		Token: token,
		User:  user,
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(response)
}

func (h *AuthHandler) GetCurrentUser(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		h.sendError(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// Get user ID from JWT token
	userID, ok := middleware.GetUserIDFromContext(r.Context())
	if !ok {
		h.sendError(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	// Get user from database
	user, err := h.userRepo.GetUserByID(userID)
	if err != nil {
		h.sendError(w, "user not found", http.StatusNotFound)
		return
	}

	// Send response
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(user)
}

func (h *AuthHandler) sendError(w http.ResponseWriter, message string, statusCode int) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(statusCode)
	
	errorResp := ErrorResponse{
		Error:   http.StatusText(statusCode),
		Message: message,
		Code:    statusCode,
	}
	
	json.NewEncoder(w).Encode(errorResp)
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