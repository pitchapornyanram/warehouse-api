package domain

import "context"

type ProductRepository interface {
	Create(ctx context.Context, p *Product) error
	GetByID(ctx context.Context, id uint) (*Product, error)
	List(ctx context.Context, offset, limit int) ([]Product, int64, error)
	Update(ctx context.Context, p *Product) error

	NextSKUNumber(ctx context.Context) (int64, error)
}

type Product struct {
	ID           uint
	SKU          string
	Name         string
	Unit         string
	ReorderPoint int
	IsActive     bool
}
