package models

import (
	"errors"
	"strings"
	"time"
)

type Item struct {
	ID                int       `json:"id" db:"id"`
	Name              string    `json:"name" db:"name"`
	Description       string    `json:"description" db:"description"`
	StartingPrice     float64   `json:"starting_price" db:"starting_price"`
	CurrentHighestBid *float64  `json:"current_highest_bid" db:"current_highest_bid"`
	SellerID          int       `json:"seller_id" db:"seller_id"`
	SellerName        string    `json:"seller_name,omitempty"`
	AuctionEndTime    time.Time `json:"auction_end_time" db:"auction_end_time"`
	TimeRemaining     string    `json:"time_remaining,omitempty"`
	IsEnded           bool      `json:"is_ended,omitempty"`
	CreatedAt         time.Time `json:"created_at" db:"created_at"`
	UpdatedAt         time.Time `json:"updated_at" db:"updated_at"`
}

type ItemCreation struct {
	Name           string    `json:"name"`
	Description    string    `json:"description"`
	StartingPrice  float64   `json:"starting_price"`
	AuctionEndTime time.Time `json:"auction_end_time"`
}

// Validation functions for Item model

// ValidateItemCreation validates item creation data
func (ic *ItemCreation) Validate() error {
	if err := validateItemName(ic.Name); err != nil {
		return err
	}
	if err := validateItemDescription(ic.Description); err != nil {
		return err
	}
	if err := validateStartingPrice(ic.StartingPrice); err != nil {
		return err
	}
	if err := validateAuctionEndTime(ic.AuctionEndTime); err != nil {
		return err
	}
	return nil
}

// validateItemName validates item name
func validateItemName(name string) error {
	name = strings.TrimSpace(name)
	if name == "" {
		return errors.New("item name is required")
	}
	if len(name) < 3 {
		return errors.New("item name must be at least 3 characters long")
	}
	if len(name) > 255 {
		return errors.New("item name must be less than 255 characters")
	}
	return nil
}

// validateItemDescription validates item description
func validateItemDescription(description string) error {
	description = strings.TrimSpace(description)
	if description == "" {
		return errors.New("item description is required")
	}
	if len(description) < 10 {
		return errors.New("item description must be at least 10 characters long")
	}
	if len(description) > 2000 {
		return errors.New("item description must be less than 2000 characters")
	}
	return nil
}

// validateStartingPrice validates starting price
func validateStartingPrice(price float64) error {
	if price <= 0 {
		return errors.New("starting price must be greater than 0")
	}
	if price > 999999.99 {
		return errors.New("starting price must be less than $999,999.99")
	}
	return nil
}

// validateAuctionEndTime validates auction end time
func validateAuctionEndTime(endTime time.Time) error {
	now := time.Now()
	if endTime.Before(now) {
		return errors.New("auction end time must be in the future")
	}
	// Minimum auction duration: 1 hour
	minEndTime := now.Add(time.Hour)
	if endTime.Before(minEndTime) {
		return errors.New("auction must run for at least 1 hour")
	}
	// Maximum auction duration: 30 days
	maxEndTime := now.Add(30 * 24 * time.Hour)
	if endTime.After(maxEndTime) {
		return errors.New("auction cannot run for more than 30 days")
	}
	return nil
}