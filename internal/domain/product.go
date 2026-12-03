package domain

type Product struct {
	ID           uint
	SKU          string
	Name         string
	Unit         string
	ReorderPoint int
	IsActive     bool
}