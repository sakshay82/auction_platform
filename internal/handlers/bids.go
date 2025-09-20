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

type BidHandler struct {
	bidRepo  repository.BidRepositoryInterface
	itemRepo repository.ItemRepositoryInterface
}

func NewBidHandler(db *sql.DB) *BidHandler {
	itemRepo := repository.NewItemRepository(db)
	bidRepo := repository.NewBidRepository(db, itemRepo)
	
	return &BidHandler{
		bidRepo:  bidRepo,
		itemRepo: itemRepo,
	}
}

// PlaceBid handles placing a bid on an auction item
func (h *BidHandler) PlaceBid(w http.ResponseWriter, r *http.Request) {
	// Extract item ID from URL path using Gorilla Mux
	vars := mux.Vars(r)
	itemIDStr, exists := vars["itemId"]
	if !exists || itemIDStr == "" {
		writeErrorResponse(w, "Invalid item ID", http.StatusBadRequest)
		return
	}
	
	itemID, err := strconv.Atoi(itemIDStr)
	if err != nil {
		writeErrorResponse(w, "Invalid item ID format", http.StatusBadRequest)
		return
	}
	
	// Get user ID from JWT token
	userID, ok := middleware.GetUserIDFromContext(r.Context())
	if !ok {
		writeErrorResponse(w, "Unauthorized", http.StatusUnauthorized)
		return
	}
	
	// Parse request body
	var bidPlacement models.BidPlacement
	if err := json.NewDecoder(r.Body).Decode(&bidPlacement); err != nil {
		writeErrorResponse(w, "Invalid request body", http.StatusBadRequest)
		return
	}
	
	// Place the bid
	bid, err := h.bidRepo.PlaceBid(&bidPlacement, itemID, userID)
	if err != nil {
		// Determine appropriate status code based on error
		statusCode := http.StatusBadRequest
		if strings.Contains(err.Error(), "not found") {
			statusCode = http.StatusNotFound
		} else if strings.Contains(err.Error(), "cannot bid on your own item") {
			statusCode = http.StatusForbidden
		} else if strings.Contains(err.Error(), "auction has ended") {
			statusCode = http.StatusConflict
		} else if strings.Contains(err.Error(), "bid must be higher") {
			statusCode = http.StatusConflict
		}
		
		writeErrorResponse(w, err.Error(), statusCode)
		return
	}
	
	// Return success response
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(map[string]interface{}{
		"message": "Bid placed successfully",
		"bid":     bid,
	})
}

// GetBids handles retrieving bid history for an auction item
func (h *BidHandler) GetBids(w http.ResponseWriter, r *http.Request) {
	// Extract item ID from URL path using Gorilla Mux
	vars := mux.Vars(r)
	itemIDStr, exists := vars["itemId"]
	if !exists || itemIDStr == "" {
		writeErrorResponse(w, "Invalid item ID", http.StatusBadRequest)
		return
	}
	
	itemID, err := strconv.Atoi(itemIDStr)
	if err != nil {
		writeErrorResponse(w, "Invalid item ID format", http.StatusBadRequest)
		return
	}
	
	// Verify item exists
	_, err = h.itemRepo.GetItemByID(itemID)
	if err != nil {
		if strings.Contains(err.Error(), "not found") {
			writeErrorResponse(w, "Item not found", http.StatusNotFound)
		} else {
			writeErrorResponse(w, "Internal server error", http.StatusInternalServerError)
		}
		return
	}
	
	// Get bids for the item
	bids, err := h.bidRepo.GetBidsByItemID(itemID)
	if err != nil {
		writeErrorResponse(w, "Failed to retrieve bids", http.StatusInternalServerError)
		return
	}
	
	// Return bids
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]interface{}{
		"bids": bids,
	})
}

// writeErrorResponse writes a JSON error response
func writeErrorResponse(w http.ResponseWriter, message string, statusCode int) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(statusCode)
	json.NewEncoder(w).Encode(map[string]interface{}{
		"error":   message,
		"code":    statusCode,
	})
}