package repository

import (
	"context"
	"errors"
	"fmt"

	"github.com/pitchapornyanram/warehouse-api/internal/domain"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type stockRepository struct{ db *gorm.DB }

func NewStockRepository(db *gorm.DB) domain.StockRepository {
	return &stockRepository{db: db}
}

var _ domain.StockRepository = (*stockRepository)(nil)

// documentSequence เก็บชื่อ Sequence และ Prefix ของเอกสารแต่ละประเภท
type documentSequence struct {
	Sequence string
	Prefix   string
}

// getDocumentSequence ใช้เลือก Sequence ตามประเภทเอกสาร
func getDocumentSequence(docType string) (documentSequence, error) {
	switch docType {
	case domain.DocReceive:
		return documentSequence{
			Sequence: "stock_receive_seq",
			Prefix:   "GR",
		}, nil

	case domain.DocIssue:
		return documentSequence{
			Sequence: "stock_issue_seq",
			Prefix:   "IS",
		}, nil

	case domain.DocTransfer:
		return documentSequence{
			Sequence: "stock_transfer_seq",
			Prefix:   "TR",
		}, nil

	case domain.DocAdjust:
		return documentSequence{
			Sequence: "stock_adjust_seq",
			Prefix:   "AD",
		}, nil

	case domain.DocReversal:
		return documentSequence{
			Sequence: "stock_reversal_seq",
			Prefix:   "RV",
		}, nil

	default:
		return documentSequence{}, fmt.Errorf("unsupported document type: %s", docType)
	}
}

// GenerateDocumentNumber จองเลขเอกสารจาก PostgreSQL Sequence
func (r *stockRepository) GenerateDocumentNumber(ctx context.Context, docType string) (string, error) {
	seq, err := getDocumentSequence(docType)
	if err != nil {
		return "", err
	}

	// ล็อกตามประเภทเอกสาร เพื่อป้องกันการชนกับการ Initialize Sequence
	lockKey := int64(0)
	switch docType {
	case domain.DocReceive:
		lockKey = 1001
	case domain.DocIssue:
		lockKey = 1002
	case domain.DocTransfer:
		lockKey = 1003
	case domain.DocAdjust:
		lockKey = 1004
	case domain.DocReversal:
		lockKey = 1005
	}

	if err := r.db.WithContext(ctx).
		Exec("SELECT pg_advisory_xact_lock(?)", lockKey).Error; err != nil {
		return "", err
	}

	var number int64
	// ส่งชื่อ Sequence เป็น parameter (?) ไม่ต่อ string เข้า SQL
	if err := r.db.WithContext(ctx).
		Raw("SELECT nextval(?)", seq.Sequence).
		Scan(&number).Error; err != nil {
		return "", err
	}

	return fmt.Sprintf("%s-%04d", seq.Prefix, number), nil
}

func (r *stockRepository) WithinTx(ctx context.Context, fn func(tx domain.StockRepository) error) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		return fn(&stockRepository{db: tx}) // repository ตัวใหม่ที่ผูกกับ tx
	})
}
func (r *stockRepository) GetBalance(ctx context.Context, productID, warehouseID uint) (int, error) {
	var balance StockBalanceModel

	err := r.db.WithContext(ctx).
		Select("quantity").
		Where("product_id = ? AND warehouse_id = ?", productID, warehouseID).
		First(&balance).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return 0, nil
		}
		return 0, err
	}

	return balance.Quantity, nil
}

func (r *stockRepository) ListStockBalances(
	ctx context.Context,
	filter domain.StockBalanceFilter,
) ([]domain.StockBalanceView, int64, error) {

	// สร้าง Query พื้นฐาน โดย JOIN ตารางสินค้าและคลังสินค้า
	buildQuery := func() *gorm.DB {
		query := r.db.WithContext(ctx).
			Table("stock_balances AS sb").
			Joins("JOIN products AS p ON p.id = sb.product_id").
			Joins("JOIN warehouses AS w ON w.id = sb.warehouse_id")

		// กรองตาม ProductID เมื่อมีการส่งค่ามา
		if filter.ProductID != nil {
			query = query.Where("sb.product_id = ?", *filter.ProductID)
		}

		// กรองตาม WarehouseID เมื่อมีการส่งค่ามา
		if filter.WarehouseID != nil {
			query = query.Where("sb.warehouse_id = ?", *filter.WarehouseID)
		}

		return query
	}

	// 1. นับจำนวนรายการทั้งหมดก่อนแบ่งหน้า
	var total int64

	if err := buildQuery().Count(&total).Error; err != nil {
		return nil, 0, err
	}

	// 2. ดึงข้อมูลพร้อมรายละเอียดสินค้าและคลัง
	var balances []domain.StockBalanceView

	err := buildQuery().
		Select(`
			sb.product_id AS product_id,
			p.sku AS product_sku,
			p.name AS product_name,
			p.unit AS product_unit,
			sb.warehouse_id AS warehouse_id,
			w.code AS warehouse_code,
			w.name AS warehouse_name,
			p.reorder_point AS product_reorder_point,
			sb.quantity AS quantity
		`).
		Order("sb.product_id ASC, sb.warehouse_id ASC").
		Offset(filter.Offset).
		Limit(filter.Limit).
		Scan(&balances).Error

	if err != nil {
		return nil, 0, err
	}

	if balances == nil {
		balances = []domain.StockBalanceView{}
	}

	return balances, total, nil
}

// GetDocumentByID ค้นหาเอกสารจาก ID
func (r *stockRepository) GetDocumentByID(ctx context.Context, documentID uint) (*domain.StockDocument, error) {
	var m StockDocumentModel

	err := r.db.WithContext(ctx).
		Where("id = ?", documentID).
		First(&m).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrDocumentNotFound
		}
		return nil, err
	}

	return &domain.StockDocument{
		ID:         m.ID,
		DocNo:      m.DocNo,
		Type:       m.Type,
		CreatedBy:  m.CreatedBy,
		CreatedAt:  m.CreatedAt,
		ReversesID: m.ReversesID,
	}, nil
}

func (r *stockRepository) ListStockMovements(
	ctx context.Context,
	filter domain.StockMovementFilter,
) ([]domain.StockMovementView, int64, error) {

	buildQuery := func() *gorm.DB {
		query := r.db.WithContext(ctx).
			Table("stock_movements AS sm").
			Joins("JOIN stock_documents AS sd ON sd.id = sm.document_id").
			Joins("JOIN products AS p ON p.id = sm.product_id").
			Joins("JOIN warehouses AS w ON w.id = sm.warehouse_id")

		if filter.From != nil {
			query = query.Where("sm.created_at >= ?", *filter.From)
		}

		if filter.To != nil {
			query = query.Where("sm.created_at <= ?", *filter.To)
		}

		if filter.ProductID != nil {
			query = query.Where("sm.product_id = ?", *filter.ProductID)
		}

		if filter.WarehouseID != nil {
			query = query.Where("sm.warehouse_id = ?", *filter.WarehouseID)
		}

		return query
	}

	// นับจำนวนรายการทั้งหมดก่อนแบ่งหน้า
	var total int64
	if err := buildQuery().Count(&total).Error; err != nil {
		return nil, 0, err
	}

	// ดึงประวัติ Movement พร้อมรายละเอียดที่เกี่ยวข้อง
	var movements []domain.StockMovementView

	err := buildQuery().
		Select(`
			sm.id AS movement_id,
			sd.id AS document_id,
			sd.doc_no AS doc_no,
			sd.type AS document_type,
			sm.product_id AS product_id,
			p.sku AS product_sku,
			p.name AS product_name,
			sm.warehouse_id AS warehouse_id,
			w.code AS warehouse_code,
			w.name AS warehouse_name,
			sm.quantity_change AS quantity_change,
			sm.created_at AS created_at,
			EXISTS (
				SELECT 1
				FROM stock_documents AS reversal
				WHERE reversal.reverses_id = sd.id
			) AS is_reversed
		`).
		Order("sm.created_at DESC, sm.id DESC").
		Offset(filter.Offset).
		Limit(filter.Limit).
		Scan(&movements).Error

	if err != nil {
		return nil, 0, err
	}

	if movements == nil {
		movements = []domain.StockMovementView{}
	}

	return movements, total, nil
}

func (r *stockRepository) ListLowStock(
	ctx context.Context,
) ([]domain.LowStockView, error) {

	var items []domain.LowStockView

	err := r.db.WithContext(ctx).
		Table("products AS p").
		Select(`
            p.id AS product_id,
            p.sku AS product_sku,
            p.name AS product_name,
            p.unit AS unit,
            p.reorder_point AS reorder_point,
            COALESCE(SUM(sb.quantity), 0) AS total_quantity
        `).
		Joins(`
            LEFT JOIN stock_balances AS sb
            ON sb.product_id = p.id
        `).
		Where("p.is_active = ?", true).
		Group("p.id").
		Having("COALESCE(SUM(sb.quantity), 0) < p.reorder_point").
		Order("p.id ASC").
		Scan(&items).Error

	if err != nil {
		return nil, err
	}

	if items == nil {
		items = []domain.LowStockView{}
	}

	return items, nil
}

// GetMovementsByDocumentID ดึง Movement ทั้งหมดของเอกสาร
func (r *stockRepository) GetMovementsByDocumentID(ctx context.Context, documentID uint) ([]domain.StockMovement, error) {
	var models []StockMovementModel

	err := r.db.WithContext(ctx).
		Where("document_id = ?", documentID).
		Order("product_id ASC, warehouse_id ASC, id ASC").
		Find(&models).Error

	if err != nil {
		return nil, err
	}

	movements := make([]domain.StockMovement, 0, len(models))

	for _, m := range models {
		movements = append(movements, domain.StockMovement{
			ID:             m.ID,
			DocumentID:     m.DocumentID,
			ProductID:      m.ProductID,
			WarehouseID:    m.WarehouseID,
			QuantityChange: m.QuantityChange,
			CreatedAt:      m.CreatedAt,
		})
	}

	return movements, nil
}

// IsDocumentReversed ตรวจสอบว่าเอกสารถูก Reversal แล้วหรือยัง
func (r *stockRepository) IsDocumentReversed(ctx context.Context, documentID uint) (bool, error) {
	var count int64

	err := r.db.WithContext(ctx).
		Model(&StockDocumentModel{}).
		Where("reverses_id = ?", documentID).
		Count(&count).Error

	if err != nil {
		return false, err
	}

	return count > 0, nil
}

func (r *stockRepository) GetBalanceForUpdate(ctx context.Context, productID, warehouseID uint) (int, error) {
	// ขั้น 1: สร้างแถวยอดคงเหลือ ถ้ายังไม่มี
	if err := r.db.WithContext(ctx).
		Omit(clause.Associations).
		Clauses(clause.OnConflict{DoNothing: true}).
		Create(&StockBalanceModel{
			ProductID:   productID,
			WarehouseID: warehouseID,
		}).Error; err != nil {
		return 0, err
	}

	// ขั้น 2: อ่านและล็อกแถวด้วย SELECT FOR UPDATE
	var balance StockBalanceModel

	err := r.db.WithContext(ctx).
		Clauses(clause.Locking{Strength: "UPDATE"}).
		Select("quantity").
		Where("product_id = ? AND warehouse_id = ?", productID, warehouseID).
		First(&balance).Error
	if err != nil {
		return 0, err
	}

	return balance.Quantity, nil
}

func (r *stockRepository) CreateDocument(ctx context.Context, d *domain.StockDocument) error {
	m := StockDocumentModel{
		DocNo: d.DocNo, Type: d.Type, CreatedBy: d.CreatedBy,
		CreatedAt: d.CreatedAt, ReversesID: d.ReversesID,
	}
	if err := r.db.WithContext(ctx).Omit(clause.Associations).Create(&m).Error; err != nil {
		if errors.Is(err, gorm.ErrDuplicatedKey) {
			return domain.ErrDuplicateDocNo
		}
		return err
	}
	d.ID = m.ID
	return nil
}

func (r *stockRepository) CreateMovement(ctx context.Context, mv *domain.StockMovement) error {
	m := StockMovementModel{
		DocumentID: mv.DocumentID, ProductID: mv.ProductID, WarehouseID: mv.WarehouseID,
		QuantityChange: mv.QuantityChange, CreatedAt: mv.CreatedAt,
	}
	if err := r.db.WithContext(ctx).Omit(clause.Associations).Create(&m).Error; err != nil {
		return err
	}
	mv.ID = m.ID
	return nil
}

func (r *stockRepository) ApplyBalanceChange(ctx context.Context, productID, warehouseID uint, change int) error {
	// ขั้น 1: ให้มีแถวยอดอยู่ก่อน (ยอด 0) ถ้ามีแล้วไม่ทำอะไร
	if err := r.db.WithContext(ctx).Omit(clause.Associations).
		Clauses(clause.OnConflict{DoNothing: true}).
		Create(&StockBalanceModel{ProductID: productID, WarehouseID: warehouseID}).Error; err != nil {
		return err
	}

	// ขั้น 2: ปรับยอดแบบมีเงื่อนไขใน SQL คำสั่งเดียว
	res := r.db.WithContext(ctx).Model(&StockBalanceModel{}).
		Where("product_id = ? AND warehouse_id = ? AND quantity + ? >= 0", productID, warehouseID, change).
		Update("quantity", gorm.Expr("quantity + ?", change))
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return domain.ErrInsufficientStock
	}
	return nil
}
