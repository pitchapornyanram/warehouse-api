package handler

import (
	"strconv"

	"github.com/gofiber/fiber/v3"

	"github.com/pitchapornyanram/warehouse-api/internal/apperror"
	"github.com/pitchapornyanram/warehouse-api/internal/domain"
	"github.com/pitchapornyanram/warehouse-api/internal/pagination"
	"github.com/pitchapornyanram/warehouse-api/internal/service"
)

type ProductHandler struct {
	svc *service.ProductService
}

func NewProductHandler(
	svc *service.ProductService,
) *ProductHandler {
	return &ProductHandler{
		svc: svc,
	}
}

type createProductRequest struct {
	SKU          string `json:"sku"`
	Name         string `json:"name"`
	Unit         string `json:"unit"`
	ReorderPoint int    `json:"reorder_point"`
}

type updateProductRequest struct {
	SKU          *string `json:"sku"`
	Name         *string `json:"name"`
	Unit         *string `json:"unit"`
	ReorderPoint *int    `json:"reorder_point"`
	IsActive     *bool   `json:"is_active"`
}

type productResponse struct {
	ID           uint   `json:"id"`
	SKU          string `json:"sku"`
	Name         string `json:"name"`
	Unit         string `json:"unit"`
	ReorderPoint int    `json:"reorder_point"`
	IsActive     bool   `json:"is_active"`
}

func toProductResponse(p *domain.Product) productResponse {
	return productResponse{
		ID:           p.ID,
		SKU:          p.SKU,
		Name:         p.Name,
		Unit:         p.Unit,
		ReorderPoint: p.ReorderPoint,
		IsActive:     p.IsActive,
	}
}

func (h *ProductHandler) Create(c fiber.Ctx) error {
	var req createProductRequest
	//อ่าน JSON ใส่ struct ถ้ารูปแบบผิดตอบ 400
	if err := c.Bind().Body(&req); err != nil {
		return apperror.Validation("รูปแบบข้อมูลไม่ถูกต้อง")
	}
	//ถ้าผ่านก็แปลงเป็น CreateProductInput แล้วส่งให้ service
	p, err := h.svc.Create(
		c.Context(),
		service.CreateProductInput{
			SKU:          req.SKU,
			Name:         req.Name,
			Unit:         req.Unit,
			ReorderPoint: req.ReorderPoint,
		},
	)
	if err != nil {
		return err
	}
	//บันทึกสำเร็จแล้ว
	return c.Status(fiber.StatusCreated).JSON(
		toProductResponse(p),
	)
}

func (h *ProductHandler) Get(c fiber.Ctx) error {
	//อ่าน id จาก URL
	id, err := strconv.ParseUint(c.Params("id"), 10, 64) //แปลงข้อความเป็นตัวเลขบวก
	if err != nil || id == 0 {
		return apperror.Validation("id ไม่ถูกต้อง")
	}

	//ส่ง id ให้ service ไปหาสินค้า uint(id)
	p, err := h.svc.Get(c.Context(), uint(id))
	if err != nil {
		return err
	}

	return c.JSON(toProductResponse(p))
}

func (h *ProductHandler) List(c fiber.Ctx) error {
	//อ่าน page กับ page_size จาก URL
	params, err := pagination.Parse(c)
	if err != nil {
		return err
	}
	//อ่านคำค้นจาก URL
	q := c.Query("q")

	//ขอรายการสินค้าจาก service
	products, total, err := h.svc.List(
		c.Context(),
		q,
		params.Offset(),
		params.PageSize,
	)
	if err != nil {
		return err
	}

	//แปลงสินค้าทุกตัวให้พร้อมส่ง
	data := make([]productResponse, 0, len(products))

	for i := range products {
		data = append(
			data,
			toProductResponse(&products[i]),
		)
	}

	return c.JSON(
		pagination.NewResponse(data, params, total),
	)
}

func (h *ProductHandler) Update(c fiber.Ctx) error {
	//อ่าน id จาก URL แล้วแปลงเป็นตัวเลขบวก ถ้าแปลงไม่ได้หรือเป็น 0 ตอบ 400
	id, err := strconv.ParseUint(c.Params("id"), 10, 64)
	if err != nil || id == 0 {
		return apperror.Validation("id ไม่ถูกต้อง")
	}

	var req updateProductRequest

	if err := c.Bind().Body(&req); err != nil {
		return apperror.Validation("รูปแบบข้อมูลไม่ถูกต้อง")
	}

	p, err := h.svc.Update(
		c.Context(),
		uint(id),
		service.UpdateProductInput{
			SKU:          req.SKU,
			Name:         req.Name,
			Unit:         req.Unit,
			ReorderPoint: req.ReorderPoint,
			IsActive:     req.IsActive,
		},
	)
	if err != nil {
		return err
	}

	return c.JSON(toProductResponse(p))
}
