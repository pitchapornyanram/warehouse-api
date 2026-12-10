package repository

import (
	"context"
	"errors"

	"github.com/pitchapornyanram/warehouse-api/internal/domain"
	"gorm.io/gorm"
)

type warehouseRepository struct {
	db *gorm.DB
}

func NewWarehouseRepository(
	db *gorm.DB,
) domain.WarehouseRepository {
	return &warehouseRepository{
		db: db,
	}
}

var _ domain.WarehouseRepository = (*warehouseRepository)(nil)

func warehouseToModel(w *domain.Warehouse) WarehouseModel {
	return WarehouseModel{
		ID:       w.ID,
		Code:     w.Code,
		Name:     w.Name,
		IsActive: w.IsActive,
	}
}

func (m *WarehouseModel) toDomain() *domain.Warehouse {
	return &domain.Warehouse{
		ID:       m.ID,
		Code:     m.Code,
		Name:     m.Name,
		IsActive: m.IsActive,
	}
}

func (r *warehouseRepository) Create(
	ctx context.Context,
	w *domain.Warehouse,
) error {
	m := warehouseToModel(w)

	if err := r.db.WithContext(ctx).Create(&m).Error; err != nil {
		if errors.Is(err, gorm.ErrDuplicatedKey) {
			return domain.ErrDuplicateWarehouseCode
		}
		return err
	}

	w.ID = m.ID
	return nil
}

func (r *warehouseRepository) GetByID(
	ctx context.Context,
	id uint,
) (*domain.Warehouse, error) {
	var m WarehouseModel

	result := r.db.WithContext(ctx).First(&m, id)

	if errors.Is(result.Error, gorm.ErrRecordNotFound) {
		return nil, nil
	}

	if result.Error != nil {
		return nil, result.Error
	}

	return m.toDomain(), nil
}

func (r *warehouseRepository) List(
	ctx context.Context,
	offset, limit int,
) ([]domain.Warehouse, int64, error) {
	var models []WarehouseModel
	var total int64

	query := r.db.WithContext(ctx).Model(&WarehouseModel{})

	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	if err := query.
		Order("id ASC").
		Offset(offset).
		Limit(limit).
		Find(&models).Error; err != nil {
		return nil, 0, err
	}

	warehouses := make([]domain.Warehouse, 0, len(models))

	for _, m := range models {
		warehouses = append(warehouses, *m.toDomain())
	}

	return warehouses, total, nil
}

func (r *warehouseRepository) Update(
	ctx context.Context,
	w *domain.Warehouse,
) error {
	m := warehouseToModel(w)

	result := r.db.WithContext(ctx).
		Model(&WarehouseModel{}).
		Where("id = ?", w.ID).
		Select("code", "name", "is_active").
		Updates(&m)

	if errors.Is(result.Error, gorm.ErrDuplicatedKey) {
		return domain.ErrDuplicateWarehouseCode
	}

	return result.Error
}
