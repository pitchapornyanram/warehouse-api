package domain

import "context"

const (
	RoleAdmin = "admin"
	RoleStaff = "staff"
)

type User struct {
	ID    uint
	Name  string
	Email string
	Role  string
}

type UserRepository interface {
	GetByID(ctx context.Context, id uint) (*User, error)
	GetAll(ctx context.Context) ([]*User, error)
}
