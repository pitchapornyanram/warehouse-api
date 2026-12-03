package domain

import "time"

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
