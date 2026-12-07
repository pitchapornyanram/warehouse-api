package domain

import "context"

type WarehouseRepository interface {
	Create(ctx context.Context, w *Warehouse) error

	GetByID(ctx context.Context, id uint) (*Warehouse, error)

	List(ctx context.Context, offset, limit int) ([]Warehouse, int64, error)

	Update(ctx context.Context, w *Warehouse) error
}
type Warehouse struct {
	ID       uint
	Code     string
	Name     string
	IsActive bool
}
