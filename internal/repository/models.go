package repository

import "time"

type UserModel struct {
	ID    uint   `gorm:"primaryKey"`
	Name  string `gorm:"type:varchar(200);not null"`
	Email string `gorm:"type:varchar(200);not null;uniqueIndex:ux_users_email"`
	Role  string `gorm:"type:varchar(20);not null;check:chk_users_role,role IN ('admin','staff')"`
}

func (UserModel) TableName() string { return "users" }

type ProductModel struct {
	ID           uint   `gorm:"primaryKey"`
	SKU          string `gorm:"type:varchar(50);not null;uniqueIndex:ux_products_sku"`
	Name         string `gorm:"type:varchar(200);not null"`
	Unit         string `gorm:"type:varchar(50);not null"`
	ReorderPoint int    `gorm:"not null;default:0;check:chk_products_reorder_point,reorder_point < 100"`
	IsActive     bool   `gorm:"not null;default:true"`
}

func (ProductModel) TableName() string { return "products" }

type WarehouseModel struct {
	ID       uint   `gorm:"primaryKey"`
	Code     string `gorm:"type:varchar(50);not null;uniqueIndex:ux_warehouses_code"`
	Name     string `gorm:"type:varchar(200);not null"`
	IsActive bool   `gorm:"not null;default:true"`
}

func (WarehouseModel) TableName() string { return "warehouses" }

type StockBalanceModel struct {
	ID          uint `gorm:"primaryKey"`
	ProductID   uint `gorm:"not null;uniqueIndex:ux_balances_product_wh,priority:1"`
	WarehouseID uint `gorm:"not null;uniqueIndex:ux_balances_product_wh,priority:2;index:idx_balances_warehouse"`
	Quantity    int  `gorm:"not null;default:0;check:chk_balances_quantity,quantity >= 0"`

	Product   ProductModel   `gorm:"foreignKey:ProductID;constraint:OnUpdate:CASCADE,OnDelete:RESTRICT"`
	Warehouse WarehouseModel `gorm:"foreignKey:WarehouseID;constraint:OnUpdate:CASCADE,OnDelete:RESTRICT"`
}

func (StockBalanceModel) TableName() string { return "stock_balances" }

type StockDocumentModel struct {
	ID         uint      `gorm:"primaryKey"`
	DocNo      string    `gorm:"type:varchar(50);not null;uniqueIndex:ux_documents_doc_no"`
	Type       string    `gorm:"type:varchar(50);not null;check:chk_documents_type,type IN ('receive','issue','transfer','adjust','reversal')"`
	CreatedBy  uint      `gorm:"not null"`
	CreatedAt  time.Time `gorm:"type:timestamptz;not null"`
	ReversesID *uint     `gorm:"uniqueIndex:ux_documents_reverses_id"`

	Creator  UserModel           `gorm:"foreignKey:CreatedBy;constraint:OnUpdate:CASCADE,OnDelete:RESTRICT"`
	Reverses *StockDocumentModel `gorm:"foreignKey:ReversesID;constraint:OnUpdate:CASCADE,OnDelete:RESTRICT"`
}

func (StockDocumentModel) TableName() string { return "stock_documents" }

type StockMovementModel struct {
	ID             uint      `gorm:"primaryKey"`
	DocumentID     uint      `gorm:"not null;index:idx_movements_document"`
	ProductID      uint      `gorm:"not null;index:idx_movements_product_created,priority:1"`
	WarehouseID    uint      `gorm:"not null;index:idx_movements_warehouse_created,priority:1"`
	QuantityChange int       `gorm:"not null;check:chk_movements_quantity_change,quantity_change <> 0"`
	CreatedAt      time.Time `gorm:"type:timestamptz;not null;index:idx_movements_product_created,priority:2;index:idx_movements_warehouse_created,priority:2"`

	Document  StockDocumentModel `gorm:"foreignKey:DocumentID;constraint:OnUpdate:CASCADE,OnDelete:RESTRICT"`
	Product   ProductModel       `gorm:"foreignKey:ProductID;constraint:OnUpdate:CASCADE,OnDelete:RESTRICT"`
	Warehouse WarehouseModel     `gorm:"foreignKey:WarehouseID;constraint:OnUpdate:CASCADE,OnDelete:RESTRICT"`
}

func (StockMovementModel) TableName() string { return "stock_movements" }