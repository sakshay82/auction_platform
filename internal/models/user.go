package models

import (
	"errors"
	"regexp"
	"strings"
	"time"
)

type User struct {
	ID           int       `json:"id" db:"id"`
	Name         string    `json:"name" db:"name"`
	Email        string    `json:"email" db:"email"`
	PasswordHash string    `json:"-" db:"password_hash"`
	CreatedAt    time.Time `json:"created_at" db:"created_at"`
	UpdatedAt    time.Time `json:"updated_at" db:"updated_at"`
}

type UserRegistration struct {
	Name     string `json:"name"`
	Email    string `json:"email"`
	Password string `json:"password"`
}

type UserLogin struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

// Validation functions for User model

var emailRegex = regexp.MustCompile(`^[a-zA-Z0-9]([a-zA-Z0-9._+%-]*[a-zA-Z0-9])?@[a-zA-Z0-9]([a-zA-Z0-9.-]*[a-zA-Z0-9])?\.[a-zA-Z]{2,}$`)

// ValidateUserRegistration validates user registration data
func (ur *UserRegistration) Validate() error {
	if err := validateName(ur.Name); err != nil {
		return err
	}
	if err := validateEmail(ur.Email); err != nil {
		return err
	}
	if err := validatePassword(ur.Password); err != nil {
		return err
	}
	return nil
}

// ValidateUserLogin validates user login data
func (ul *UserLogin) Validate() error {
	if err := validateEmail(ul.Email); err != nil {
		return err
	}
	if strings.TrimSpace(ul.Password) == "" {
		return errors.New("password is required")
	}
	return nil
}

// validateName validates user name
func validateName(name string) error {
	name = strings.TrimSpace(name)
	if name == "" {
		return errors.New("name is required")
	}
	if len(name) < 2 {
		return errors.New("name must be at least 2 characters long")
	}
	if len(name) > 100 {
		return errors.New("name must be less than 100 characters")
	}
	return nil
}

// validateEmail validates email format
func validateEmail(email string) error {
	email = strings.TrimSpace(email)
	if email == "" {
		return errors.New("email is required")
	}
	if len(email) > 255 {
		return errors.New("email must be less than 255 characters")
	}
	// Check for consecutive dots
	if strings.Contains(email, "..") {
		return errors.New("invalid email format")
	}
	if !emailRegex.MatchString(email) {
		return errors.New("invalid email format")
	}
	return nil
}

// validatePassword validates password strength
func validatePassword(password string) error {
	if password == "" {
		return errors.New("password is required")
	}
	if len(password) < 6 {
		return errors.New("password must be at least 6 characters long")
	}
	if len(password) > 100 {
		return errors.New("password must be less than 100 characters")
	}
	return nil
}