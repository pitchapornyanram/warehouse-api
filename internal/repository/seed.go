package repository

import (
	"context"
	"fmt"
	"time"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type seedLine struct {
	SKU           string
	WarehouseCode string
	Change        int
}

type seedDoc struct {
	DocNo          string
	Type           string
	CreatedByEmail string
	ReversesDocNo  string // "" = ไม่ใช่เอกสารกลับรายการ
	CreatedAt      time.Time
	Lines          []seedLine
}

func Seed(ctx context.Context, db *gorm.DB) error {
	return db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := seedUsers(tx); err != nil {
			return err
		}
		if err := seedWarehouses(tx); err != nil {
			return err
		}
		if err := seedProducts(tx); err != nil {
			return err
		}

		return seedDocuments(tx)
	})
}

func seedUsers(tx *gorm.DB) error {
	users := []UserModel{
		{Name: "Admin 1", Email: "admin1@example.com", Role: "admin"},
		{Name: "Admin 2", Email: "admin2@example.com", Role: "admin"},
		{Name: "Staff 1", Email: "staff1@example.com", Role: "staff"},
		{Name: "Staff 2", Email: "staff2@example.com", Role: "staff"},
	}

	return tx.Clauses(clause.OnConflict{
		DoNothing: true,
	}).Create(&users).Error
}

func seedWarehouses(tx *gorm.DB) error {
	warehouses := []WarehouseModel{
		{Code: "WH-A", Name: "คลังหลัก"},
		{Code: "WH-B", Name: "คลังสาขา"},
	}

	return tx.Clauses(clause.OnConflict{
		DoNothing: true,
	}).Create(&warehouses).Error
}

func seedProducts(tx *gorm.DB) error {
	products := []ProductModel{
		{SKU: "P001", Name: "สินค้า A", Unit: "ชิ้น", ReorderPoint: 10},
		{SKU: "P002", Name: "สินค้า B", Unit: "ชิ้น", ReorderPoint: 20},
		{SKU: "P003", Name: "สินค้า C", Unit: "ชิ้น", ReorderPoint: 30},
		{SKU: "P004", Name: "สินค้า D", Unit: "ชิ้น", ReorderPoint: 40},
		{SKU: "P005", Name: "สินค้า E", Unit: "ชิ้น", ReorderPoint: 50},
		{SKU: "P006", Name: "สินค้า F", Unit: "ชิ้น", ReorderPoint: 60},
		{SKU: "P007", Name: "สินค้า G", Unit: "ชิ้น", ReorderPoint: 70},
		{SKU: "P008", Name: "สินค้า H", Unit: "ชิ้น", ReorderPoint: 80},
		{SKU: "P009", Name: "สินค้า I", Unit: "ชิ้น", ReorderPoint: 90},
		{SKU: "P010", Name: "สินค้า J", Unit: "ชิ้น", ReorderPoint: 100},
	}

	return tx.Clauses(clause.OnConflict{
		DoNothing: true,
	}).Create(&products).Error
}

func seedDocuments(tx *gorm.DB) error {
	docs := []seedDoc{
		{
			DocNo:          "GR-0001",
			Type:           "receive",
			CreatedByEmail: "admin1@example.com",
			CreatedAt:      time.Date(2026, 11, 10, 9, 0, 0, 0, time.UTC),
			Lines: []seedLine{
				{SKU: "P001", WarehouseCode: "WH-A", Change: 100},
				{SKU: "P002", WarehouseCode: "WH-A", Change: 50},
				{SKU: "P003", WarehouseCode: "WH-A", Change: 40},
				{SKU: "P004", WarehouseCode: "WH-A", Change: 60},  // จุดสั่งซื้อ 40
				{SKU: "P005", WarehouseCode: "WH-A", Change: 70},  // 50
				{SKU: "P006", WarehouseCode: "WH-A", Change: 80},  // 60
				{SKU: "P007", WarehouseCode: "WH-A", Change: 100}, // 70
				{SKU: "P008", WarehouseCode: "WH-A", Change: 100}, // 80
				{SKU: "P009", WarehouseCode: "WH-A", Change: 120}, // 90
			},
		},
		{
			DocNo: "GR-0002", Type: "receive", CreatedByEmail: "staff1@example.com",
			CreatedAt: time.Date(2026, 11, 12, 10, 0, 0, 0, time.UTC),
			Lines: []seedLine{
				{SKU: "P001", WarehouseCode: "WH-A", Change: 20},
				{SKU: "P002", WarehouseCode: "WH-B", Change: 10},
			},
		},
		{
			DocNo:          "IS-0001",
			Type:           "issue",
			CreatedByEmail: "admin1@example.com",
			CreatedAt:      time.Date(2026, 11, 14, 14, 0, 0, 0, time.UTC),
			Lines: []seedLine{
				{SKU: "P001", WarehouseCode: "WH-A", Change: -20},
				{SKU: "P003", WarehouseCode: "WH-A", Change: -25},
			},
		},
	}

	for _, doc := range docs {
		if err := seedOneDocument(tx, doc); err != nil {
			return err
		}
	}

	return nil
}

// tx *gorm.DB	รับ Transaction จาก GORM
func seedOneDocument(tx *gorm.DB, d seedDoc) error {
	// ตรวจสอบว่าเอกสารต้องมีรายการสินค้าอย่างน้อย 1 รายการ
	if len(d.Lines) == 0 {
		return fmt.Errorf("document %s must have at least one line", d.DocNo)
	}
	// 1) หา ID ของ user และเอกสารที่ถูกกลับ (ถ้ามี) จาก email / doc_no
	var user UserModel
	if err := tx.
		Where("email = ?", d.CreatedByEmail).
		First(&user).Error; err != nil {
		return fmt.Errorf(
			"find user %s: %w",
			d.CreatedByEmail,
			err,
		)
	}
	var reversesID *uint
	if d.ReversesDocNo != "" {
		var orig StockDocumentModel
		if err := tx.Where("doc_no = ?", d.ReversesDocNo).First(&orig).Error; err != nil {
			return fmt.Errorf("find reversed document %s: %w", d.ReversesDocNo, err)
		}
		reversesID = &orig.ID
	}
	// 2) สร้างหัวเอกสาร ถ้า doc_no ซ้ำให้ข้าม
	doc := StockDocumentModel{
		DocNo:      d.DocNo,
		Type:       d.Type,
		CreatedBy:  user.ID,
		CreatedAt:  d.CreatedAt,
		ReversesID: reversesID, // ถ้าเป็นเอกสารกลับรายการ ต้องหา ID ของเอกสารที่ถูกกลับ
	}
	res := tx.Omit(clause.Associations).Clauses(clause.OnConflict{DoNothing: true}).Create(&doc)
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return nil // เคย seed เอกสารนี้แล้ว ข้ามทั้งใบ ไม่แตะ movement/balance
	}
	// 3) วนทุกบรรทัด: สร้าง movement + ปรับ balance
	for _, l := range d.Lines {
		// หา productID, warehouseID จาก sku / code
		var product ProductModel
		if err := tx.Where("sku = ?", l.SKU).First(&product).Error; err != nil {
			return fmt.Errorf(
				"find product %s: %w",
				l.SKU,
				err,
			)
		}
		var warehouse WarehouseModel
		if err := tx.Where("code = ?", l.WarehouseCode).First(&warehouse).Error; err != nil {
			return fmt.Errorf(
				"find warehouse %s: %w",
				l.WarehouseCode,
				err,
			)
		}
		// สร้าง movement (CreatedAt = doc.CreatedAt)
		movement := StockMovementModel{
			DocumentID:     doc.ID,
			ProductID:      product.ID,
			WarehouseID:    warehouse.ID,
			QuantityChange: l.Change,
			CreatedAt:      doc.CreatedAt,
		}
		if err := tx.Omit(clause.Associations).Create(&movement).Error; err != nil {
			return fmt.Errorf("create movement %s: %w", d.DocNo, err)
		}

		// ขั้นที่ 1: ให้มีแถว balance อยู่ก่อน (ยอด 0) ถ้ามีแล้วไม่ทำอะไร
		if err := tx.Omit(clause.Associations).
			Clauses(clause.OnConflict{DoNothing: true}).
			Create(&StockBalanceModel{ProductID: product.ID, WarehouseID: warehouse.ID}).Error; err != nil {
			return fmt.Errorf("ensure balance row: %w", err)
		}

		// ขั้นที่ 2: ปรับยอดด้วย UPDATE (ถ้าติดลบ CHECK จะล้มและ rollback ทั้งหมด)
		upd := tx.Model(&StockBalanceModel{}).
			Where("product_id = ? AND warehouse_id = ?", product.ID, warehouse.ID).
			Update("quantity", gorm.Expr("quantity + ?", l.Change))
		if upd.Error != nil {
			return fmt.Errorf("update balance %s/%s: %w", l.SKU, l.WarehouseCode, upd.Error)
		}
		if upd.RowsAffected != 1 {
			return fmt.Errorf("balance row not found for %s/%s", l.SKU, l.WarehouseCode)
		}
	}
	return nil
}
