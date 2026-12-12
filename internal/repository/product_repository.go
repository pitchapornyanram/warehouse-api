package repository

import (
	"context"
	"errors"

	"github.com/pitchapornyanram/warehouse-api/internal/domain"
	"gorm.io/gorm"
)

type productRepository struct {
	db *gorm.DB
}

func NewProductRepository(db *gorm.DB) domain.ProductRepository {
	return &productRepository{
		db: db,
	}
}

var _ domain.ProductRepository = (*productRepository)(nil)

func (r *productRepository) Create(
	ctx context.Context,
	p *domain.Product,
) error {
	//แปลงเป็น ProductModel
	m := productToModel(p)
	//GORM ส่งให้ฐานข้อมูลจริง
	if err := r.db.WithContext(ctx).Create(&m).Error; err != nil {
		if errors.Is(err, gorm.ErrDuplicatedKey) {
			return domain.ErrDuplicateSKU
		}
		return err
	}
	//คัดลอก id ที่ฐานข้อมูลกลับไปใส่ในสินค้าที่ service ถืออยู่
	p.ID = m.ID
	return nil
}

func (r *productRepository) GetByID(
	ctx context.Context,
	id uint,
) (*domain.Product, error) {
	var m ProductModel

	//หาแถวแรกที่ id ตรง แล้วเติมลงกล่อง m
	result := r.db.WithContext(ctx).First(&m, id)

	if errors.Is(result.Error, gorm.ErrRecordNotFound) {
		return nil, nil
	}

	if result.Error != nil {
		return nil, result.Error
	}

	return m.toDomain(), nil
}

func (r *productRepository) List(
	ctx context.Context,
	q string,
	offset, limit int,
) ([]domain.Product, int64, error) {
	var models []ProductModel
	var total int64

	query := r.db.WithContext(ctx).Model(&ProductModel{})

	// ค้นหาจาก SKU หรือชื่อสินค้า
	if q != "" {
		keyword := "%" + q + "%"
		query = query.Where(
			"sku ILIKE ? OR name ILIKE ?",
			keyword,
			keyword,
		)
	}

	// นับจำนวนสินค้าที่ตรงกับคำค้นหา ก่อนแบ่งหน้า
	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	// ดึงข้อมูลตาม Pagination
	if err := query.
		Order("id ASC").
		Offset(offset).
		Limit(limit).
		Find(&models).Error; err != nil {
		return nil, 0, err
	}

	products := make([]domain.Product, 0, len(models))

	for _, m := range models {
		products = append(products, *m.toDomain())
	}

	return products, total, nil
}

func (r *productRepository) Update(
	ctx context.Context,
	p *domain.Product,
) error {
	m := productToModel(p)

	result := r.db.WithContext(ctx).
		Model(&ProductModel{}).
		Where("id = ?", p.ID).
		//Select ระบุคอลัมน์ เพื่อให้ค่า false และ 0 ถูกบันทึกด้วย
		Select(
			"sku",
			"name",
			"unit",
			"reorder_point",
			"is_active",
		).
		Updates(&m)

	if errors.Is(result.Error, gorm.ErrDuplicatedKey) {
		return domain.ErrDuplicateSKU
	}
	return result.Error
}

func productToModel(p *domain.Product) ProductModel {
	return ProductModel{
		ID:           p.ID,
		SKU:          p.SKU,
		Name:         p.Name,
		Unit:         p.Unit,
		ReorderPoint: p.ReorderPoint,
		IsActive:     p.IsActive,
	}
}

func (m *ProductModel) toDomain() *domain.Product {
	return &domain.Product{
		ID:           m.ID,
		SKU:          m.SKU,
		Name:         m.Name,
		Unit:         m.Unit,
		ReorderPoint: m.ReorderPoint,
		IsActive:     m.IsActive,
	}
}
