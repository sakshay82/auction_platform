package models

import (
	"errors"
	"time"
)

type Bid struct {
	ID         int       `json:"id" db:"id"`
	ItemID     int       `json:"item_id" db:"item_id"`
	BidderID   int       `json:"bidder_id" db:"bidder_id"`
	BidderName string    `json:"bidder_name,omitempty"`
	Amount     float64   `json:"amount" db:"amount"`
	CreatedAt  time.Time `json:"created_at" db:"created_at"`
}

type BidPlacement struct {
	Amount float64 `json:"amount"`
}

// Validation functions for Bid model

// ValidateBidPlacement validates bid placement data
func (bp *BidPlacement) Validate() error {
	return validateBidAmount(bp.Amount)
}

// ValidateBidAgainstItem validates bid against item constraints
func (bp *BidPlacement) ValidateBidAgainstItem(item *Item, bidderID int) error {
	// Basic amount validation
	if err := validateBidAmount(bp.Amount); err != nil {
		return err
	}
	
	// Check if auction has ended
	if time.Now().After(item.AuctionEndTime) {
		return errors.New("auction has ended")
	}
	
	// Check if bidder is not the seller
	if bidderID == item.SellerID {
		return errors.New("cannot bid on your own item")
	}
	
	// Check if bid is higher than current highest bid or starting price
	minBid := item.StartingPrice
	if item.CurrentHighestBid != nil {
		minBid = *item.CurrentHighestBid
	}
	
	if bp.Amount <= minBid {
		return errors.New("bid must be higher than current highest bid")
	}
	
	return nil
}

// validateBidAmount validates bid amount
func validateBidAmount(amount float64) error {
	if amount <= 0 {
		return errors.New("bid amount must be greater than 0")
	}
	if amount > 999999.99 {
		return errors.New("bid amount must be less than $999,999.99")
	}
	return nil
}