package service

import (
	"context"
	"errors"
	"strings"

	"github.com/pitchapornyanram/warehouse-api/internal/apperror"
	"github.com/pitchapornyanram/warehouse-api/internal/domain"
)

type ProductService struct {
	repo domain.ProductRepository
}

func NewProductService(
	repo domain.ProductRepository,
) *ProductService {
	return &ProductService{
		repo: repo,
	}
}

type CreateProductInput struct {
	SKU          string
	Name         string
	Unit         string
	ReorderPoint int
}

type UpdateProductInput struct {
	SKU          *string
	Name         *string
	Unit         *string
	ReorderPoint *int
	IsActive     *bool
}

func (s *ProductService) Create(
	ctx context.Context,
	in CreateProductInput,
) (*domain.Product, error) {

	if strings.TrimSpace(in.SKU) == "" {
		return nil, apperror.Validation("กรุณาระบุรหัสสินค้า")
	}

	if strings.TrimSpace(in.Name) == "" {
		return nil, apperror.Validation("กรุณาระบุชื่อสินค้า")
	}

	if strings.TrimSpace(in.Unit) == "" {
		return nil, apperror.Validation("กรุณาระบุหน่วยสินค้า")
	}

	if in.ReorderPoint < 0 {
		return nil, apperror.Validation(
			"reorder_point ต้องไม่น้อยกว่า 0",
		)
	}

	//เตรียมข้อมูลสินค้า
	p := &domain.Product{
		SKU:          strings.TrimSpace(in.SKU),
		Name:         strings.TrimSpace(in.Name),
		Unit:         strings.TrimSpace(in.Unit),
		ReorderPoint: in.ReorderPoint,
		IsActive:     true,
	}

	if err := s.repo.Create(ctx, p); err != nil {
		if errors.Is(err, domain.ErrDuplicateSKU) {
			//ถ้า sku ซ้ำ
			return nil, apperror.SKUAlreadyExists()
		}
		return nil, err
	}

	return p, nil
}

func (s *ProductService) Get(
	ctx context.Context,
	id uint,
) (*domain.Product, error) {
	p, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if p == nil {
		return nil, apperror.ProductNotFound()
	}

	return p, nil
}

func (s *ProductService) List(
	ctx context.Context,
	q string,
	offset, limit int,
) ([]domain.Product, int64, error) {
	q = strings.TrimSpace(q)

	return s.repo.List(ctx, q, offset, limit)
}

func (s *ProductService) Update(
	ctx context.Context,
	id uint,
	in UpdateProductInput,
) (*domain.Product, error) {

	// 1. ค้นหาสินค้าที่ต้องการแก้ไขและเพื่อเอาข้อมูลเดิมมาเป็นฐาน
	p, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if p == nil {
		return nil, apperror.ProductNotFound()
	}

	if in.SKU != nil {
		if strings.TrimSpace(*in.SKU) == "" {
			return nil, apperror.Validation("กรุณาระบุรหัสสินค้า")
		}
		p.SKU = strings.TrimSpace(*in.SKU)
	}

	// 2. แก้ไขชื่อ เฉพาะเมื่อผู้ใช้ส่งมา
	if in.Name != nil {
		if strings.TrimSpace(*in.Name) == "" {
			return nil, apperror.Validation("กรุณาระบุชื่อสินค้า")
		}
		p.Name = strings.TrimSpace(*in.Name)
	}

	// 3. แก้ไขหน่วย เฉพาะเมื่อผู้ใช้ส่งมา
	if in.Unit != nil {
		if strings.TrimSpace(*in.Unit) == "" {
			return nil, apperror.Validation("กรุณาระบุหน่วยสินค้า")
		}
		p.Unit = strings.TrimSpace(*in.Unit)
	}

	// 4. แก้ไข ReorderPoint เฉพาะเมื่อผู้ใช้ส่งมา
	if in.ReorderPoint != nil {
		if *in.ReorderPoint < 0 {
			return nil, apperror.Validation(
				"reorder_point ต้องไม่น้อยกว่า 0",
			)
		}
		p.ReorderPoint = *in.ReorderPoint
	}

	// 5. แก้ไขสถานะ เฉพาะเมื่อผู้ใช้ส่งมา
	if in.IsActive != nil {
		p.IsActive = *in.IsActive
	}

	// 6. บันทึกข้อมูล
	if err := s.repo.Update(ctx, p); err != nil {
		if errors.Is(err, domain.ErrDuplicateSKU) {
			return nil, apperror.SKUAlreadyExists()
		}
		return nil, err
	}

	return p, nil
}
