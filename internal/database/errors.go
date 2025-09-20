package database

import (
	"database/sql"
	"errors"
	"strings"

	"github.com/lib/pq"
)

// Common database error types
var (
	ErrRecordNotFound    = errors.New("record not found")
	ErrDuplicateKey      = errors.New("duplicate key violation")
	ErrForeignKeyViolation = errors.New("foreign key violation")
	ErrCheckViolation    = errors.New("check constraint violation")
	ErrConnectionFailed  = errors.New("database connection failed")
)

// HandleDBError converts database-specific errors to application errors
func HandleDBError(err error) error {
	if err == nil {
		return nil
	}

	// Handle sql.ErrNoRows
	if errors.Is(err, sql.ErrNoRows) {
		return ErrRecordNotFound
	}

	// Handle PostgreSQL specific errors
	var pqErr *pq.Error
	if errors.As(err, &pqErr) {
		switch pqErr.Code {
		case "23505": // unique_violation
			return ErrDuplicateKey
		case "23503": // foreign_key_violation
			return ErrForeignKeyViolation
		case "23514": // check_violation
			return ErrCheckViolation
		case "08000", "08003", "08006": // connection errors
			return ErrConnectionFailed
		}
	}

	// Handle connection errors
	if strings.Contains(err.Error(), "connection refused") ||
		strings.Contains(err.Error(), "no such host") {
		return ErrConnectionFailed
	}

	// Return original error if not handled
	return err
}

// IsNotFoundError checks if the error is a "not found" error
func IsNotFoundError(err error) bool {
	return errors.Is(err, ErrRecordNotFound)
}

// IsDuplicateKeyError checks if the error is a duplicate key error
func IsDuplicateKeyError(err error) bool {
	return errors.Is(err, ErrDuplicateKey)
}

// IsForeignKeyViolationError checks if the error is a foreign key violation
func IsForeignKeyViolationError(err error) bool {
	return errors.Is(err, ErrForeignKeyViolation)
}

// IsConnectionError checks if the error is a connection error
func IsConnectionError(err error) bool {
	return errors.Is(err, ErrConnectionFailed)
}