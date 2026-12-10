package domain

import (
	"context"
	"time"
)

const (
	DocReceive  = "receive"
	DocIssue    = "issue"
	DocTransfer = "transfer"
	DocAdjust   = "adjust"
	DocReversal = "reversal"
)

type StockBalance struct {
	ID          uint
	ProductID   uint
	WarehouseID uint
	Quantity    int
}

type StockDocument struct {
	ID         uint
	DocNo      string
	Type       string
	CreatedBy  uint
	CreatedAt  time.Time
	ReversesID *uint // nil = ไม่ใช่เอกสารกลับรายการ
}

type StockMovement struct {
	ID             uint
	DocumentID     uint
	ProductID      uint
	WarehouseID    uint
	QuantityChange int
	CreatedAt      time.Time
}

// StockLine = การเปลี่ยนยอด 1 บรรทัดก่อนบันทึก  Change มีเครื่องหมาย: + เข้า, - ออก
type StockLine struct {
	ProductID   uint
	WarehouseID uint
	Change      int
}

// PostedDocument = ผลลัพธ์หลังบันทึกสำเร็จ (หัวเอกสาร + บรรทัด)
type PostedDocument struct {
	Document  StockDocument
	Movements []StockMovement
}

type StockRepository interface {
	// WithinTx เปิด transaction แล้วเรียก fn ด้วย repository ที่ผูกกับ transaction นั้น
	// fn คืน error → rollback ทั้งหมด, คืน nil → commit
	WithinTx(ctx context.Context, fn func(tx StockRepository) error) error

	// สร้างเลขเอกสารอัตโนมัติตามประเภทเอกสาร
	GenerateDocumentNumber(ctx context.Context, docType string) (string, error)
	// อ่านยอดคงเหลือของสินค้าในคลัง
	GetBalance(ctx context.Context, productID, warehouseID uint) (int, error)

	// อ่านและล็อกยอดคงเหลือของสินค้า ต้องเรียกภายใน WithinTx เท่านั้น
	GetBalanceForUpdate(ctx context.Context, productID, warehouseID uint) (int, error)

	// ดึงยอดคงเหลือทั้งหมดตามเงื่อนไข พร้อมจำนวนรายการทั้งหมด
	ListStockBalances(
		ctx context.Context,
		filter StockBalanceFilter,
	) ([]StockBalanceView, int64, error)

	// ดึงประวัติการเคลื่อนไหวสินค้าตามเงื่อนไข พร้อมจำนวนรายการทั้งหมด
	ListStockMovements(
		ctx context.Context,
		filter StockMovementFilter,
	) ([]StockMovementView, int64, error)
	// ดึงรายงานสินค้าที่มีจำนวนคงเหลือต่ำกว่าจุดสั่งซื้อ
	ListLowStock(ctx context.Context) ([]LowStockView, error)

	// ค้นหาเอกสารจาก ID
	GetDocumentByID(ctx context.Context, documentID uint) (*StockDocument, error)

	// ดึง Movement ทั้งหมดของเอกสาร
	GetMovementsByDocumentID(ctx context.Context, documentID uint) ([]StockMovement, error)

	// ตรวจสอบว่าเอกสารถูก Reversal แล้วหรือยัง
	IsDocumentReversed(ctx context.Context, documentID uint) (bool, error)

	// เมธอด 3 ตัวด้านล่างต้องเรียกภายใน WithinTx เท่านั้น
	CreateDocument(ctx context.Context, d *StockDocument) error // doc_no ซ้ำ → ErrDuplicateDocNo
	CreateMovement(ctx context.Context, m *StockMovement) error
	ApplyBalanceChange(ctx context.Context, productID, warehouseID uint, change int) error // ยอดไม่พอ → ErrInsufficientStock
}

type StockBalanceFilter struct {
	ProductID   *uint
	WarehouseID *uint
	Offset      int
	Limit       int
}

type StockBalanceView struct {
	ProductID           uint
	ProductSKU          string
	ProductName         string
	ProductUnit         string
	WarehouseID         uint
	WarehouseCode       string
	WarehouseName       string
	Quantity            int
	ProductReorderPoint int
}

type StockMovementFilter struct {
	From        *time.Time //From และ To เป็น Pointer เพราะผู้ใช้อาจไม่ส่งวันที่มาก็ได้
	To          *time.Time
	ProductID   *uint
	WarehouseID *uint //เป็น Pointer เพราะผู้ใช้อาจไม่กรองคลังสินค้า
	Offset      int   //Offset and Limit ใช้สำหรับ Pagination
	Limit       int
}
type StockMovementView struct {
	MovementID     uint
	DocumentID     uint
	DocNo          string
	DocumentType   string
	ProductID      uint
	ProductSKU     string
	ProductName    string
	WarehouseID    uint
	WarehouseCode  string
	WarehouseName  string
	QuantityChange int
	CreatedAt      time.Time
	IsReversed     bool
}

type LowStockView struct {
	ProductID     uint
	ProductSKU    string
	ProductName   string
	Unit          string
	ReorderPoint  int
	TotalQuantity int
}
