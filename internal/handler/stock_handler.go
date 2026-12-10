package handler

import (
	"strconv"
	"time"

	"github.com/gofiber/fiber/v3"
	"github.com/pitchapornyanram/warehouse-api/internal/apperror"
	"github.com/pitchapornyanram/warehouse-api/internal/domain"
	"github.com/pitchapornyanram/warehouse-api/internal/middleware"
	"github.com/pitchapornyanram/warehouse-api/internal/pagination"
	"github.com/pitchapornyanram/warehouse-api/internal/service"
)

type StockHandler struct{ svc *service.StockService }

func NewStockHandler(svc *service.StockService) *StockHandler {
	return &StockHandler{svc: svc}
}

type lineRequest struct {
	ProductID uint `json:"product_id"`
	Quantity  int  `json:"quantity"`
}

type moveRequest struct {
	WarehouseID uint          `json:"warehouse_id"`
	Lines       []lineRequest `json:"lines"`
}

type transferRequest struct {
	FromWarehouseID uint          `json:"from_warehouse_id"`
	ToWarehouseID   uint          `json:"to_warehouse_id"`
	Lines           []lineRequest `json:"lines"`
}

type adjustLineRequest struct {
	ProductID      uint `json:"product_id"`
	ActualQuantity int  `json:"actual_quantity"`
}

type adjustRequest struct {
	WarehouseID uint                `json:"warehouse_id"`
	Lines       []adjustLineRequest `json:"lines"`
}

type movementResponse struct {
	ProductID      uint `json:"product_id"`
	WarehouseID    uint `json:"warehouse_id"`
	QuantityChange int  `json:"quantity_change"`
}

type documentResponse struct {
	ID         uint               `json:"id"`
	DocNo      string             `json:"doc_no"`
	Type       string             `json:"type"`
	CreatedBy  uint               `json:"created_by"`
	CreatedAt  time.Time          `json:"created_at"`
	ReversesID *uint              `json:"reverses_id"`
	Movements  []movementResponse `json:"movements"`
}

type stockBalanceResponse struct {
	ProductID           uint   `json:"product_id"`
	ProductSKU          string `json:"product_sku"`
	ProductName         string `json:"product_name"`
	ProductUnit         string `json:"unit"`
	WarehouseID         uint   `json:"warehouse_id"`
	WarehouseCode       string `json:"warehouse_code"`
	WarehouseName       string `json:"warehouse_name"`
	Quantity            int    `json:"quantity"`
	ProductReorderPoint int    `json:"reorder_point"`
}
type stockMovementResponse struct {
	MovementID     uint      `json:"movement_id"`
	DocumentID     uint      `json:"document_id"`
	DocNo          string    `json:"doc_no"`
	DocumentType   string    `json:"document_type"`
	ProductID      uint      `json:"product_id"`
	ProductSKU     string    `json:"product_sku"`
	ProductName    string    `json:"product_name"`
	WarehouseID    uint      `json:"warehouse_id"`
	WarehouseCode  string    `json:"warehouse_code"`
	WarehouseName  string    `json:"warehouse_name"`
	QuantityChange int       `json:"quantity_change"`
	CreatedAt      time.Time `json:"created_at"`
	IsReversed     bool      `json:"is_reversed"`
}

func toDocumentResponse(d domain.PostedDocument) documentResponse {
	ms := make([]movementResponse, 0, len(d.Movements))
	for _, m := range d.Movements {
		ms = append(ms, movementResponse{m.ProductID, m.WarehouseID, m.QuantityChange})
	}
	return documentResponse{
		ID: d.Document.ID, DocNo: d.Document.DocNo, Type: d.Document.Type,
		CreatedBy: d.Document.CreatedBy, CreatedAt: d.Document.CreatedAt,
		ReversesID: d.Document.ReversesID, Movements: ms,
	}
}

type lowStockResponse struct {
	ProductID     uint   `json:"product_id"`
	ProductSKU    string `json:"product_sku"`
	ProductName   string `json:"product_name"`
	Unit          string `json:"unit"`
	ReorderPoint  int    `json:"reorder_point"`
	TotalQuantity int    `json:"total_quantity"`
}

func (h *StockHandler) parse(c fiber.Ctx) (service.MoveInput, error) {
	var req moveRequest
	if err := c.Bind().Body(&req); err != nil {
		return service.MoveInput{}, apperror.Validation("รูปแบบ JSON ไม่ถูกต้องหรือชนิดข้อมูลผิด")
	}
	lines := make([]service.LineInput, 0, len(req.Lines))
	for _, l := range req.Lines {
		lines = append(lines, service.LineInput{ProductID: l.ProductID, Quantity: l.Quantity})
	}
	return service.MoveInput{
		WarehouseID: req.WarehouseID,
		Lines:       lines,
	}, nil
}

func (h *StockHandler) parseTransfer(c fiber.Ctx) (service.TransferInput, error) {
	var req transferRequest

	if err := c.Bind().Body(&req); err != nil {
		return service.TransferInput{}, apperror.Validation("รูปแบบ JSON ไม่ถูกต้องหรือชนิดข้อมูลผิด")
	}

	lines := make([]service.LineInput, 0, len(req.Lines))

	for _, l := range req.Lines {
		lines = append(lines, service.LineInput{
			ProductID: l.ProductID,
			Quantity:  l.Quantity,
		})
	}

	return service.TransferInput{
		FromWarehouseID: req.FromWarehouseID,
		ToWarehouseID:   req.ToWarehouseID,
		Lines:           lines,
	}, nil
}

func (h *StockHandler) parseAdjust(c fiber.Ctx) (service.AdjustInput, error) {
	var req adjustRequest

	if err := c.Bind().Body(&req); err != nil {
		return service.AdjustInput{}, apperror.Validation("รูปแบบ JSON ไม่ถูกต้องหรือชนิดข้อมูลผิด")
	}

	lines := make([]service.AdjustLineInput, 0, len(req.Lines))

	for _, l := range req.Lines {
		lines = append(lines, service.AdjustLineInput{
			ProductID:      l.ProductID,
			ActualQuantity: l.ActualQuantity,
		})
	}

	return service.AdjustInput{
		WarehouseID: req.WarehouseID,
		Lines:       lines,
	}, nil
}

func (h *StockHandler) Receive(c fiber.Ctx) error {
	in, err := h.parse(c)
	if err != nil {
		return err
	}
	doc, err := h.svc.Receive(c.Context(), middleware.CurrentUser(c), in)
	if err != nil {
		return err
	}
	return c.Status(fiber.StatusCreated).JSON(toDocumentResponse(*doc))
}

func (h *StockHandler) Issue(c fiber.Ctx) error {
	in, err := h.parse(c)
	if err != nil {
		return err
	}
	doc, err := h.svc.Issue(c.Context(), middleware.CurrentUser(c), in)
	if err != nil {
		return err
	}
	return c.Status(fiber.StatusCreated).JSON(toDocumentResponse(*doc))
}

func (h *StockHandler) Transfer(c fiber.Ctx) error {
	in, err := h.parseTransfer(c)
	if err != nil {
		return err
	}

	doc, err := h.svc.Transfer(
		c.Context(),
		middleware.CurrentUser(c),
		in,
	)
	if err != nil {
		return err
	}

	return c.Status(fiber.StatusCreated).JSON(toDocumentResponse(*doc))
}

func (h *StockHandler) Adjust(c fiber.Ctx) error {
	in, err := h.parseAdjust(c)
	if err != nil {
		return err
	}

	doc, err := h.svc.Adjust(
		c.Context(),
		middleware.CurrentUser(c),
		in,
	)
	if err != nil {
		return err
	}

	// ถ้าไม่มีการเปลี่ยนแปลงยอด ไม่สร้างเอกสาร
	if doc == nil {
		return c.Status(fiber.StatusOK).JSON(fiber.Map{
			"message": "ไม่มีการเปลี่ยนแปลงยอดสินค้า",
		})
	}

	return c.Status(fiber.StatusCreated).JSON(toDocumentResponse(*doc))
}

func (h *StockHandler) Reverse(c fiber.Ctx) error {
	// 1. อ่าน document ID จาก URL
	id, err := strconv.ParseUint(c.Params("id"), 10, 64)
	if err != nil || id == 0 {
		return apperror.Validation("document_id ต้องเป็นจำนวนเต็มบวก")
	}

	// 2. เรียก Service เพื่อทำ Reversal
	doc, err := h.svc.Reverse(
		c.Context(),
		middleware.CurrentUser(c),
		uint(id),
	)
	if err != nil {
		return err
	}

	// 3. ส่งผลลัพธ์กลับ
	return c.Status(fiber.StatusCreated).JSON(toDocumentResponse(*doc))
}

func toStockBalanceResponse(b domain.StockBalanceView) stockBalanceResponse {
	return stockBalanceResponse{
		ProductID:           b.ProductID,
		ProductSKU:          b.ProductSKU,
		ProductName:         b.ProductName,
		ProductUnit:         b.ProductUnit,
		WarehouseID:         b.WarehouseID,
		WarehouseCode:       b.WarehouseCode,
		WarehouseName:       b.WarehouseName,
		Quantity:            b.Quantity,
		ProductReorderPoint: b.ProductReorderPoint,
	}
}
func toStockMovementResponse(m domain.StockMovementView) stockMovementResponse {
	return stockMovementResponse{
		MovementID:     m.MovementID,
		DocumentID:     m.DocumentID,
		DocNo:          m.DocNo,
		DocumentType:   m.DocumentType,
		ProductID:      m.ProductID,
		ProductSKU:     m.ProductSKU,
		ProductName:    m.ProductName,
		WarehouseID:    m.WarehouseID,
		WarehouseCode:  m.WarehouseCode,
		WarehouseName:  m.WarehouseName,
		QuantityChange: m.QuantityChange,
		CreatedAt:      m.CreatedAt,
		IsReversed:     m.IsReversed,
	}
}

func toLowStockResponse(item domain.LowStockView) lowStockResponse {
	return lowStockResponse{
		ProductID:     item.ProductID,
		ProductSKU:    item.ProductSKU,
		ProductName:   item.ProductName,
		Unit:          item.Unit,
		ReorderPoint:  item.ReorderPoint,
		TotalQuantity: item.TotalQuantity,
	}
}

func (h *StockHandler) ListBalances(c fiber.Ctx) error {
	// 1. อ่านและตรวจสอบ product_id
	var productID *uint
	if raw := c.Query("product_id"); raw != "" {
		id, err := strconv.ParseUint(raw, 10, 64)
		if err != nil || id == 0 {
			return apperror.Validation("product_id ต้องเป็นจำนวนเต็มบวก")
		}

		value := uint(id)
		productID = &value
	}

	// 2. อ่านและตรวจสอบ warehouse_id
	var warehouseID *uint
	if raw := c.Query("warehouse_id"); raw != "" {
		id, err := strconv.ParseUint(raw, 10, 64)
		if err != nil || id == 0 {
			return apperror.Validation("warehouse_id ต้องเป็นจำนวนเต็มบวก")
		}

		value := uint(id)
		warehouseID = &value
	}

	// 3. อ่าน Pagination
	page, err := pagination.Parse(c)
	if err != nil {
		return err
	}

	// 4. สร้าง Filter ส่งให้ Service
	filter := domain.StockBalanceFilter{
		ProductID:   productID,
		WarehouseID: warehouseID,
		Offset:      page.Offset(),
		Limit:       page.PageSize,
	}

	// 5. เรียก Service
	balances, total, err := h.svc.ListStockBalances(c.Context(), filter)
	if err != nil {
		return err
	}

	// 6. แปลงผลลัพธ์เป็น Response
	data := make([]stockBalanceResponse, 0, len(balances))
	for _, b := range balances {
		data = append(data, toStockBalanceResponse(b))
	}

	return c.JSON(pagination.NewResponse(data, page, total))
}

func (h *StockHandler) ListMovements(c fiber.Ctx) error {
	loc, err := time.LoadLocation("Asia/Bangkok")
	if err != nil {
		return err
	}

	// อ่านและตรวจสอบ product_id
	var productID *uint
	if raw := c.Query("product_id"); raw != "" {
		id, err := strconv.ParseUint(raw, 10, 64)
		if err != nil || id == 0 {
			return apperror.Validation("product_id ต้องเป็นจำนวนเต็มบวก")
		}

		value := uint(id)
		productID = &value
	}

	var from *time.Time
	if raw := c.Query("from"); raw != "" {
		date, err := time.ParseInLocation("2006-01-02", raw, loc)
		if err != nil {
			return apperror.Validation("from ต้องอยู่ในรูปแบบ YYYY-MM-DD")
		}

		from = &date
	}

	var to *time.Time
	if raw := c.Query("to"); raw != "" {
		date, err := time.ParseInLocation("2006-01-02", raw, loc)
		if err != nil {
			return apperror.Validation("to ต้องอยู่ในรูปแบบ YYYY-MM-DD")
		}

		endOfDay := date.AddDate(0, 0, 1).Add(-time.Nanosecond)
		to = &endOfDay
	}

	// 3. อ่านและตรวจสอบ warehouse_id
	var warehouseID *uint
	if raw := c.Query("warehouse_id"); raw != "" {
		id, err := strconv.ParseUint(raw, 10, 64)
		if err != nil || id == 0 {
			return apperror.Validation("warehouse_id ต้องเป็นจำนวนเต็มบวก")
		}

		value := uint(id)
		warehouseID = &value
	}

	// 4. ตรวจสอบช่วงวันที่
	if from != nil && to != nil && from.After(*to) {
		return apperror.Validation("from ต้องไม่มากกว่า to")
	}

	// 5. อ่าน Pagination
	page, err := pagination.Parse(c)
	if err != nil {
		return err
	}

	// 6. สร้าง Filter
	filter := domain.StockMovementFilter{
		From:        from,
		To:          to,
		ProductID:   productID,
		WarehouseID: warehouseID,
		Offset:      page.Offset(),
		Limit:       page.PageSize,
	}

	// 7. เรียก Service
	movements, total, err := h.svc.ListStockMovements(
		c.Context(),
		filter,
	)
	if err != nil {
		return err
	}

	// 8. แปลงข้อมูลเป็น Response
	data := make([]stockMovementResponse, 0, len(movements))
	for _, m := range movements {
		data = append(data, toStockMovementResponse(m))
	}

	return c.JSON(pagination.NewResponse(data, page, total))
}

func (h *StockHandler) ListLowStock(c fiber.Ctx) error {
	items, err := h.svc.ListLowStock(c.Context())
	if err != nil {
		return err
	}

	data := make([]lowStockResponse, 0, len(items))
	for _, item := range items {
		data = append(data, toLowStockResponse(item))
	}

	return c.JSON(fiber.Map{
		"data": data,
	})
}
