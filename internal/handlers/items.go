package handlers

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"simple-auction-platform/internal/middleware"
	"simple-auction-platform/internal/models"
	"simple-auction-platform/internal/repository"
	"strconv"
	"strings"

	"github.com/gorilla/mux"
)

type ItemHandler struct {
	itemRepo repository.ItemRepositoryInterface
}

func NewItemHandler(db *sql.DB) *ItemHandler {
	return &ItemHandler{
		itemRepo: repository.NewItemRepository(db),
	}
}

// GetItems handles GET /api/items - List all active auction items
func (h *ItemHandler) GetItems(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		h.sendError(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	items, err := h.itemRepo.GetActiveItems()
	if err != nil {
		h.sendError(w, "failed to retrieve items", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]interface{}{
		"items": items,
	})
}

// GetItem handles GET /api/items/{id} - Get specific item details
func (h *ItemHandler) GetItem(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		h.sendError(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// Extract item ID from URL path using Gorilla Mux
	vars := mux.Vars(r)
	itemIDStr, exists := vars["itemId"]
	if !exists || itemIDStr == "" {
		h.sendError(w, "invalid item ID", http.StatusBadRequest)
		return
	}

	itemID, err := strconv.Atoi(itemIDStr)
	if err != nil {
		h.sendError(w, "invalid item ID format", http.StatusBadRequest)
		return
	}

	item, err := h.itemRepo.GetItemByID(itemID)
	if err != nil {
		if strings.Contains(err.Error(), "not found") {
			h.sendError(w, "item not found", http.StatusNotFound)
		} else {
			h.sendError(w, "failed to retrieve item", http.StatusInternalServerError)
		}
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(item)
}

// CreateItem handles POST /api/items - Create new auction item (authenticated)
func (h *ItemHandler) CreateItem(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		h.sendError(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// Get user ID from JWT token
	userID, ok := middleware.GetUserIDFromContext(r.Context())
	if !ok {
		h.sendError(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	var itemCreation models.ItemCreation
	if err := json.NewDecoder(r.Body).Decode(&itemCreation); err != nil {
		h.sendError(w, "invalid JSON format", http.StatusBadRequest)
		return
	}

	// Validate input
	if err := itemCreation.Validate(); err != nil {
		h.sendError(w, err.Error(), http.StatusBadRequest)
		return
	}

	// Create item
	item, err := h.itemRepo.CreateItem(&itemCreation, userID)
	if err != nil {
		h.sendError(w, "failed to create item", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(map[string]interface{}{
		"message": "Item created successfully",
		"item":    item,
	})
}

func (h *ItemHandler) sendError(w http.ResponseWriter, message string, statusCode int) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(statusCode)
	
	errorResp := ErrorResponse{
		Error:   http.StatusText(statusCode),
		Message: message,
		Code:    statusCode,
	}
	
	json.NewEncoder(w).Encode(errorResp)
}