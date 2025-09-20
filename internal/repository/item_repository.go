package repository

import (
	"database/sql"
	"errors"
	"fmt"
	"simple-auction-platform/internal/models"
	"time"
)

// ItemRepositoryInterface defines the contract for item repository operations
type ItemRepositoryInterface interface {
	CreateItem(item *models.ItemCreation, sellerID int) (*models.Item, error)
	GetActiveItems() ([]*models.Item, error)
	GetItemByID(id int) (*models.Item, error)
	UpdateCurrentHighestBid(itemID int, bidAmount float64) error
}

// ItemRepository handles item database operations
type ItemRepository struct {
	db *sql.DB
}

// NewItemRepository creates a new ItemRepository instance
func NewItemRepository(db *sql.DB) ItemRepositoryInterface {
	return &ItemRepository{db: db}
}

// Ensure ItemRepository implements ItemRepositoryInterface
var _ ItemRepositoryInterface = (*ItemRepository)(nil)

// CreateItem creates a new auction item in the database
func (r *ItemRepository) CreateItem(itemCreation *models.ItemCreation, sellerID int) (*models.Item, error) {
	if itemCreation == nil {
		return nil, errors.New("item creation data cannot be nil")
	}
	
	if sellerID <= 0 {
		return nil, errors.New("seller ID must be positive")
	}
	
	// Validate item creation data
	if err := itemCreation.Validate(); err != nil {
		return nil, err
	}
	
	query := `
		INSERT INTO items (name, description, starting_price, seller_id, auction_end_time, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
		RETURNING id, created_at, updated_at`
	
	now := time.Now()
	item := &models.Item{
		Name:           itemCreation.Name,
		Description:    itemCreation.Description,
		StartingPrice:  itemCreation.StartingPrice,
		SellerID:       sellerID,
		AuctionEndTime: itemCreation.AuctionEndTime,
	}
	
	err := r.db.QueryRow(
		query,
		item.Name,
		item.Description,
		item.StartingPrice,
		item.SellerID,
		item.AuctionEndTime,
		now,
		now,
	).Scan(&item.ID, &item.CreatedAt, &item.UpdatedAt)
	
	if err != nil {
		return nil, err
	}
	
	// Set computed fields
	item.IsEnded = item.AuctionEndTime.Before(time.Now())
	item.TimeRemaining = calculateTimeRemaining(item.AuctionEndTime)
	
	return item, nil
}

// GetActiveItems retrieves all active auction items with current bid information
func (r *ItemRepository) GetActiveItems() ([]*models.Item, error) {
	query := `
		SELECT 
			i.id, 
			i.name, 
			i.description, 
			i.starting_price, 
			i.current_highest_bid,
			i.seller_id,
			u.name as seller_name,
			i.auction_end_time,
			i.created_at,
			i.updated_at
		FROM items i
		JOIN users u ON i.seller_id = u.id
		WHERE i.auction_end_time > $1
		ORDER BY i.created_at DESC`
	
	now := time.Now()
	rows, err := r.db.Query(query, now)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	
	var items []*models.Item
	for rows.Next() {
		item := &models.Item{}
		err := rows.Scan(
			&item.ID,
			&item.Name,
			&item.Description,
			&item.StartingPrice,
			&item.CurrentHighestBid,
			&item.SellerID,
			&item.SellerName,
			&item.AuctionEndTime,
			&item.CreatedAt,
			&item.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		
		// Set computed fields
		item.IsEnded = item.AuctionEndTime.Before(now)
		item.TimeRemaining = calculateTimeRemaining(item.AuctionEndTime)
		
		items = append(items, item)
	}
	
	if err = rows.Err(); err != nil {
		return nil, err
	}
	
	return items, nil
}

// GetItemByID retrieves a specific item by ID with seller information
func (r *ItemRepository) GetItemByID(id int) (*models.Item, error) {
	if id <= 0 {
		return nil, errors.New("item ID must be positive")
	}
	
	query := `
		SELECT 
			i.id, 
			i.name, 
			i.description, 
			i.starting_price, 
			i.current_highest_bid,
			i.seller_id,
			u.name as seller_name,
			i.auction_end_time,
			i.created_at,
			i.updated_at
		FROM items i
		JOIN users u ON i.seller_id = u.id
		WHERE i.id = $1`
	
	item := &models.Item{}
	err := r.db.QueryRow(query, id).Scan(
		&item.ID,
		&item.Name,
		&item.Description,
		&item.StartingPrice,
		&item.CurrentHighestBid,
		&item.SellerID,
		&item.SellerName,
		&item.AuctionEndTime,
		&item.CreatedAt,
		&item.UpdatedAt,
	)
	
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, errors.New("item not found")
		}
		return nil, err
	}
	
	// Set computed fields
	now := time.Now()
	item.IsEnded = item.AuctionEndTime.Before(now)
	item.TimeRemaining = calculateTimeRemaining(item.AuctionEndTime)
	
	return item, nil
}

// UpdateCurrentHighestBid updates the current highest bid for an item
func (r *ItemRepository) UpdateCurrentHighestBid(itemID int, bidAmount float64) error {
	if itemID <= 0 {
		return errors.New("item ID must be positive")
	}
	
	if bidAmount <= 0 {
		return errors.New("bid amount must be positive")
	}
	
	query := `
		UPDATE items 
		SET current_highest_bid = $1, updated_at = $2
		WHERE id = $3`
	
	now := time.Now()
	result, err := r.db.Exec(query, bidAmount, now, itemID)
	if err != nil {
		return err
	}
	
	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}
	
	if rowsAffected == 0 {
		return errors.New("item not found")
	}
	
	return nil
}

// calculateTimeRemaining calculates the time remaining for an auction
func calculateTimeRemaining(endTime time.Time) string {
	now := time.Now()
	if endTime.Before(now) {
		return "Ended"
	}
	
	duration := endTime.Sub(now)
	
	days := int(duration.Hours()) / 24
	hours := int(duration.Hours()) % 24
	minutes := int(duration.Minutes()) % 60
	
	if days > 0 {
		return fmt.Sprintf("%dd %dh %dm", days, hours, minutes)
	} else if hours > 0 {
		return fmt.Sprintf("%dh %dm", hours, minutes)
	} else {
		return fmt.Sprintf("%dm", minutes)
	}
}