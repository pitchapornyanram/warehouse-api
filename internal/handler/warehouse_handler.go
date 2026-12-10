package handler

import (
	"strconv"

	"github.com/gofiber/fiber/v3"
	"github.com/pitchapornyanram/warehouse-api/internal/apperror"
	"github.com/pitchapornyanram/warehouse-api/internal/domain"
	"github.com/pitchapornyanram/warehouse-api/internal/pagination"
	"github.com/pitchapornyanram/warehouse-api/internal/service"
)

type WarehouseHandler struct {
	svc *service.WarehouseService
}

func NewWarehouseHandler(
	svc *service.WarehouseService,
) *WarehouseHandler {
	return &WarehouseHandler{
		svc: svc,
	}
}

type createWarehouseRequest struct {
	Code string `json:"code"`
	Name string `json:"name"`
}

type updateWarehouseRequest struct {
	Code     *string `json:"code"`
	Name     *string `json:"name"`
	IsActive *bool   `json:"is_active"`
}

type warehouseResponse struct {
	ID       uint   `json:"id"`
	Code     string `json:"code"`
	Name     string `json:"name"`
	IsActive bool   `json:"is_active"`
}

func toWarehouseResponse(
	w *domain.Warehouse,
) warehouseResponse {
	return warehouseResponse{
		ID:       w.ID,
		Code:     w.Code,
		Name:     w.Name,
		IsActive: w.IsActive,
	}
}

func (h *WarehouseHandler) Create(c fiber.Ctx) error {
	var req createWarehouseRequest

	if err := c.Bind().Body(&req); err != nil {
		return apperror.Validation("รูปแบบข้อมูลไม่ถูกต้อง")
	}

	w, err := h.svc.Create(
		c.Context(),
		service.CreateWarehouseInput{
			Code: req.Code,
			Name: req.Name,
		},
	)
	if err != nil {
		return err
	}

	return c.Status(fiber.StatusCreated).JSON(
		toWarehouseResponse(w),
	)
}

func (h *WarehouseHandler) Get(c fiber.Ctx) error {
	id, err := strconv.ParseUint(c.Params("id"), 10, 64)
	if err != nil || id == 0 {
		return apperror.Validation("id ไม่ถูกต้อง")
	}

	w, err := h.svc.Get(c.Context(), uint(id))
	if err != nil {
		return err
	}

	return c.JSON(toWarehouseResponse(w))
}

func (h *WarehouseHandler) List(c fiber.Ctx) error {
	params, err := pagination.Parse(c)
	if err != nil {
		return err
	}

	warehouses, total, err := h.svc.List(
		c.Context(),
		params.Offset(),
		params.PageSize,
	)
	if err != nil {
		return err
	}

	data := make([]warehouseResponse, 0, len(warehouses))

	for i := range warehouses {
		data = append(
			data,
			toWarehouseResponse(&warehouses[i]),
		)
	}

	return c.JSON(
		pagination.NewResponse(data, params, total),
	)
}

func (h *WarehouseHandler) Update(c fiber.Ctx) error {
	id, err := strconv.ParseUint(c.Params("id"), 10, 64)
	if err != nil || id == 0 {
		return apperror.Validation("id ไม่ถูกต้อง")
	}

	var req updateWarehouseRequest

	if err := c.Bind().Body(&req); err != nil {
		return apperror.Validation("รูปแบบข้อมูลไม่ถูกต้อง")
	}

	w, err := h.svc.Update(
		c.Context(),
		uint(id),
		service.UpdateWarehouseInput{
			Code:     req.Code,
			Name:     req.Name,
			IsActive: req.IsActive,
		},
	)
	if err != nil {
		return err
	}

	return c.JSON(toWarehouseResponse(w))
}
