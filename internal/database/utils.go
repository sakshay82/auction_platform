package database

import (
	"database/sql"
	"fmt"
)

// Transaction wraps a function in a database transaction
func Transaction(db *sql.DB, fn func(*sql.Tx) error) error {
	tx, err := db.Begin()
	if err != nil {
		return fmt.Errorf("failed to begin transaction: %w", err)
	}
	
	defer func() {
		if p := recover(); p != nil {
			tx.Rollback()
			panic(p) // re-throw panic after rollback
		} else if err != nil {
			tx.Rollback() // rollback on error
		} else {
			err = tx.Commit() // commit on success
		}
	}()
	
	err = fn(tx)
	return err
}

// Ping checks if the database connection is alive
func Ping(db *sql.DB) error {
	if err := db.Ping(); err != nil {
		return HandleDBError(err)
	}
	return nil
}

// GetStats returns database connection statistics
func GetStats(db *sql.DB) sql.DBStats {
	return db.Stats()
}