package database

import (
	"database/sql"
	"fmt"
)

// Migration represents a database migration
type Migration struct {
	Version int
	Name    string
	Up      string
	Down    string
}

// migrations contains all database migrations in order
var migrations = []Migration{
	{
		Version: 1,
		Name:    "create_users_table",
		Up: `
			CREATE TABLE IF NOT EXISTS users (
				id SERIAL PRIMARY KEY,
				name VARCHAR(255) NOT NULL,
				email VARCHAR(255) UNIQUE NOT NULL,
				password_hash VARCHAR(255) NOT NULL,
				created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
				updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
			);
			
			CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
		`,
		Down: `DROP TABLE IF EXISTS users;`,
	},
	{
		Version: 2,
		Name:    "create_items_table",
		Up: `
			CREATE TABLE IF NOT EXISTS items (
				id SERIAL PRIMARY KEY,
				name VARCHAR(255) NOT NULL,
				description TEXT,
				starting_price DECIMAL(10,2) NOT NULL CHECK (starting_price > 0),
				current_highest_bid DECIMAL(10,2) DEFAULT NULL,
				seller_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
				auction_end_time TIMESTAMP NOT NULL,
				created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
				updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
			);
			
			CREATE INDEX IF NOT EXISTS idx_items_seller_id ON items(seller_id);
			CREATE INDEX IF NOT EXISTS idx_items_auction_end_time ON items(auction_end_time);
		`,
		Down: `DROP TABLE IF EXISTS items;`,
	},
	{
		Version: 3,
		Name:    "create_bids_table",
		Up: `
			CREATE TABLE IF NOT EXISTS bids (
				id SERIAL PRIMARY KEY,
				item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
				bidder_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
				amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
				created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
				UNIQUE(item_id, bidder_id, amount)
			);
			
			CREATE INDEX IF NOT EXISTS idx_bids_item_id ON bids(item_id);
			CREATE INDEX IF NOT EXISTS idx_bids_bidder_id ON bids(bidder_id);
			CREATE INDEX IF NOT EXISTS idx_bids_created_at ON bids(created_at);
		`,
		Down: `DROP TABLE IF EXISTS bids;`,
	},
	{
		Version: 4,
		Name:    "create_schema_migrations_table",
		Up: `
			CREATE TABLE IF NOT EXISTS schema_migrations (
				version INTEGER PRIMARY KEY,
				applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
			);
		`,
		Down: `DROP TABLE IF EXISTS schema_migrations;`,
	},
}

// RunMigrations executes all pending migrations
func RunMigrations(db *sql.DB) error {
	// First, ensure the schema_migrations table exists
	if err := createSchemaMigrationsTable(db); err != nil {
		return fmt.Errorf("failed to create schema_migrations table: %w", err)
	}

	// Get current migration version
	currentVersion, err := getCurrentMigrationVersion(db)
	if err != nil {
		return fmt.Errorf("failed to get current migration version: %w", err)
	}

	// Run pending migrations
	for _, migration := range migrations {
		if migration.Version <= currentVersion {
			continue // Skip already applied migrations
		}

		if err := runMigration(db, migration); err != nil {
			return fmt.Errorf("failed to run migration %d (%s): %w", 
				migration.Version, migration.Name, err)
		}
	}

	return nil
}

// createSchemaMigrationsTable creates the schema_migrations table if it doesn't exist
func createSchemaMigrationsTable(db *sql.DB) error {
	query := `
		CREATE TABLE IF NOT EXISTS schema_migrations (
			version INTEGER PRIMARY KEY,
			applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		);
	`
	_, err := db.Exec(query)
	return err
}

// getCurrentMigrationVersion returns the highest applied migration version
func getCurrentMigrationVersion(db *sql.DB) (int, error) {
	var version int
	query := "SELECT COALESCE(MAX(version), 0) FROM schema_migrations"
	err := db.QueryRow(query).Scan(&version)
	if err != nil {
		return 0, err
	}
	return version, nil
}

// runMigration executes a single migration
func runMigration(db *sql.DB, migration Migration) error {
	// Start transaction
	tx, err := db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	// Execute migration
	if _, err := tx.Exec(migration.Up); err != nil {
		return err
	}

	// Record migration as applied
	if _, err := tx.Exec("INSERT INTO schema_migrations (version) VALUES ($1)", 
		migration.Version); err != nil {
		return err
	}

	// Commit transaction
	return tx.Commit()
}