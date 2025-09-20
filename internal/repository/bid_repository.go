package repository

import (
	"database/sql"
	"errors"
	"simple-auction-platform/internal/models"
	"time"
)

// BidRepositoryInterface defines the contract for bid repository operations
type BidRepositoryInterface interface {
	PlaceBid(bid *models.BidPlacement, itemID, bidderID int) (*models.Bid, error)
	GetBidsByItemID(itemID int) ([]*models.Bid, error)
	GetHighestBidForItem(itemID int) (*models.Bid, error)
}

// BidRepository handles bid database operations
type BidRepository struct {
	db           *sql.DB
	itemRepo     ItemRepositoryInterface
}

// NewBidRepository creates a new BidRepository instance
func NewBidRepository(db *sql.DB, itemRepo ItemRepositoryInterface) BidRepositoryInterface {
	return &BidRepository{
		db:       db,
		itemRepo: itemRepo,
	}
}

// Ensure BidRepository implements BidRepositoryInterface
var _ BidRepositoryInterface = (*BidRepository)(nil)

// PlaceBid places a new bid on an item with validation
func (r *BidRepository) PlaceBid(bidPlacement *models.BidPlacement, itemID, bidderID int) (*models.Bid, error) {
	if bidPlacement == nil {
		return nil, errors.New("bid placement data cannot be nil")
	}
	
	if itemID <= 0 {
		return nil, errors.New("item ID must be positive")
	}
	
	if bidderID <= 0 {
		return nil, errors.New("bidder ID must be positive")
	}
	
	// Get the item to validate the bid
	item, err := r.itemRepo.GetItemByID(itemID)
	if err != nil {
		return nil, err
	}
	
	// Validate bid against item constraints
	if err := bidPlacement.ValidateBidAgainstItem(item, bidderID); err != nil {
		return nil, err
	}
	
	// Start a transaction to ensure consistency
	tx, err := r.db.Begin()
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()
	
	// Insert the bid
	query := `
		INSERT INTO bids (item_id, bidder_id, amount, created_at)
		VALUES ($1, $2, $3, $4)
		RETURNING id, created_at`
	
	now := time.Now()
	bid := &models.Bid{
		ItemID:   itemID,
		BidderID: bidderID,
		Amount:   bidPlacement.Amount,
	}
	
	err = tx.QueryRow(query, bid.ItemID, bid.BidderID, bid.Amount, now).Scan(&bid.ID, &bid.CreatedAt)
	if err != nil {
		return nil, err
	}
	
	// Update the item's current highest bid
	updateQuery := `
		UPDATE items 
		SET current_highest_bid = $1, updated_at = $2
		WHERE id = $3`
	
	_, err = tx.Exec(updateQuery, bid.Amount, now, itemID)
	if err != nil {
		return nil, err
	}
	
	// Commit the transaction
	if err = tx.Commit(); err != nil {
		return nil, err
	}
	
	return bid, nil
}

// GetBidsByItemID retrieves all bids for a specific item ordered by amount descending
func (r *BidRepository) GetBidsByItemID(itemID int) ([]*models.Bid, error) {
	if itemID <= 0 {
		return nil, errors.New("item ID must be positive")
	}
	
	query := `
		SELECT 
			b.id,
			b.item_id,
			b.bidder_id,
			u.name as bidder_name,
			b.amount,
			b.created_at
		FROM bids b
		JOIN users u ON b.bidder_id = u.id
		WHERE b.item_id = $1
		ORDER BY b.amount DESC, b.created_at ASC`
	
	rows, err := r.db.Query(query, itemID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	
	var bids []*models.Bid
	for rows.Next() {
		bid := &models.Bid{}
		err := rows.Scan(
			&bid.ID,
			&bid.ItemID,
			&bid.BidderID,
			&bid.BidderName,
			&bid.Amount,
			&bid.CreatedAt,
		)
		if err != nil {
			return nil, err
		}
		
		bids = append(bids, bid)
	}
	
	if err = rows.Err(); err != nil {
		return nil, err
	}
	
	return bids, nil
}

// GetHighestBidForItem retrieves the highest bid for a specific item
func (r *BidRepository) GetHighestBidForItem(itemID int) (*models.Bid, error) {
	if itemID <= 0 {
		return nil, errors.New("item ID must be positive")
	}
	
	query := `
		SELECT 
			b.id,
			b.item_id,
			b.bidder_id,
			u.name as bidder_name,
			b.amount,
			b.created_at
		FROM bids b
		JOIN users u ON b.bidder_id = u.id
		WHERE b.item_id = $1
		ORDER BY b.amount DESC, b.created_at ASC
		LIMIT 1`
	
	bid := &models.Bid{}
	err := r.db.QueryRow(query, itemID).Scan(
		&bid.ID,
		&bid.ItemID,
		&bid.BidderID,
		&bid.BidderName,
		&bid.Amount,
		&bid.CreatedAt,
	)
	
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, nil // No bids found, return nil without error
		}
		return nil, err
	}
	
	return bid, nil
}