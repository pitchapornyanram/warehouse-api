package service

import (
	"context"
	"errors"
	"strings"

	"github.com/pitchapornyanram/warehouse-api/internal/apperror"
	"github.com/pitchapornyanram/warehouse-api/internal/domain"
)

type WarehouseService struct {
	repo domain.WarehouseRepository
}

func NewWarehouseService(
	repo domain.WarehouseRepository,
) *WarehouseService {
	return &WarehouseService{
		repo: repo,
	}
}

type CreateWarehouseInput struct {
	Code string
	Name string
}

type UpdateWarehouseInput struct {
	Code     *string
	Name     *string
	IsActive *bool
}

func (s *WarehouseService) Create(
	ctx context.Context,
	in CreateWarehouseInput,
) (*domain.Warehouse, error) {

	code := strings.TrimSpace(in.Code)
	name := strings.TrimSpace(in.Name)

	if code == "" {
		return nil, apperror.Validation("กรุณาระบุรหัสคลังสินค้า")
	}

	if name == "" {
		return nil, apperror.Validation("กรุณาระบุชื่อคลังสินค้า")
	}

	w := &domain.Warehouse{
		Code:     code,
		Name:     name,
		IsActive: true,
	}

	if err := s.repo.Create(ctx, w); err != nil {
		if errors.Is(err, domain.ErrDuplicateWarehouseCode) {
			return nil, apperror.WarehouseCodeTaken()
		}
		return nil, err
	}

	return w, nil
}

func (s *WarehouseService) Get(
	ctx context.Context,
	id uint,
) (*domain.Warehouse, error) {
	w, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if w == nil {
		return nil, apperror.WarehouseNotFound()
	}

	return w, nil
}

func (s *WarehouseService) List(
	ctx context.Context,
	offset, limit int,
) ([]domain.Warehouse, int64, error) {
	return s.repo.List(ctx, offset, limit)
}


func (s *WarehouseService) Update(
	ctx context.Context,
	id uint,
	in UpdateWarehouseInput,
) (*domain.Warehouse, error) {

	w, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if w == nil {
		return nil, apperror.WarehouseNotFound()
	}

	if in.Code != nil {
		code := strings.TrimSpace(*in.Code)

		if code == "" {
			return nil, apperror.Validation("กรุณาระบุรหัสคลังสินค้า")
		}

		w.Code = code
	}

	if in.Name != nil {
		name := strings.TrimSpace(*in.Name)

		if name == "" {
			return nil, apperror.Validation("กรุณาระบุชื่อคลังสินค้า")
		}

		w.Name = name
	}

	if in.IsActive != nil {
		w.IsActive = *in.IsActive
	}

	if err := s.repo.Update(ctx, w); err != nil {
		if errors.Is(err, domain.ErrDuplicateWarehouseCode) {
			return nil, apperror.WarehouseCodeTaken()
		}
		return nil, err
	}

	return w, nil
}

