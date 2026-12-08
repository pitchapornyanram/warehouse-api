package service

import (
	"context"
	"errors"
	"sort"
	"time"

	"github.com/pitchapornyanram/warehouse-api/internal/apperror"
	"github.com/pitchapornyanram/warehouse-api/internal/domain"
)

type StockService struct {
	stock      domain.StockRepository
	products   domain.ProductRepository
	warehouses domain.WarehouseRepository
}

func NewStockService(s domain.StockRepository, p domain.ProductRepository, w domain.WarehouseRepository) *StockService {
	return &StockService{stock: s, products: p, warehouses: w}
}

type LineInput struct {
	ProductID uint
	Quantity  int
}

type MoveInput struct {
	WarehouseID uint
	Lines       []LineInput
}

type TransferInput struct {
	FromWarehouseID uint
	ToWarehouseID   uint
	Lines           []LineInput
}

type AdjustLineInput struct {
	ProductID      uint
	ActualQuantity int
}

type AdjustInput struct {
	WarehouseID uint
	Lines       []AdjustLineInput
}

func (s *StockService) Receive(ctx context.Context, actor *domain.User, in MoveInput) (*domain.PostedDocument, error) {
	return s.move(ctx, actor, domain.DocReceive, +1, in)
}

func (s *StockService) Issue(ctx context.Context, actor *domain.User, in MoveInput) (*domain.PostedDocument, error) {
	return s.move(ctx, actor, domain.DocIssue, -1, in)
}

func (s *StockService) Transfer(
	ctx context.Context,
	actor *domain.User,
	in TransferInput,
) (*domain.PostedDocument, error) {

	// 1) ตรวจสอบคลังต้นทางและปลายทาง
	if in.FromWarehouseID == 0 || in.ToWarehouseID == 0 {
		return nil, apperror.Validation("warehouse_id ต้องเป็นจำนวนเต็มบวก")
	}

	if in.FromWarehouseID == in.ToWarehouseID {
		return nil, apperror.Validation("คลังต้นทางและปลายทางต้องไม่เป็นคลังเดียวกัน")
	}

	// 2) ตรวจสอบจำนวนรายการสินค้า
	if len(in.Lines) < 1 || len(in.Lines) > 100 {
		return nil, apperror.Validation("lines ต้องมี 1-100 บรรทัด")
	}

	// 3) ตรวจสอบสินค้าและจำนวน
	seen := make(map[uint]bool, len(in.Lines))

	for _, l := range in.Lines {
		if l.ProductID == 0 {
			return nil, apperror.Validation("product_id ต้องเป็นจำนวนเต็มบวก")
		}

		if l.Quantity < 1 || l.Quantity > 1_000_000 {
			return nil, apperror.Validation("quantity ต้องอยู่ระหว่าง 1 ถึง 1,000,000")
		}

		if seen[l.ProductID] {
			return nil, apperror.Validation("product_id ซ้ำกันในเอกสารเดียว")
		}

		seen[l.ProductID] = true
	}

	// 4) ตรวจสอบคลังต้นทาง
	fromWarehouse, err := s.warehouses.GetByID(ctx, in.FromWarehouseID)
	if err != nil {
		return nil, err
	}
	if fromWarehouse == nil {
		return nil, apperror.WarehouseNotFound()
	}
	if !fromWarehouse.IsActive {
		return nil, apperror.WarehouseInactive()
	}

	// 5) ตรวจสอบคลังปลายทาง
	toWarehouse, err := s.warehouses.GetByID(ctx, in.ToWarehouseID)
	if err != nil {
		return nil, err
	}
	if toWarehouse == nil {
		return nil, apperror.WarehouseNotFound()
	}
	if !toWarehouse.IsActive {
		return nil, apperror.WarehouseInactive()
	}

	// 6) ตรวจสอบสินค้า
	for _, l := range in.Lines {
		p, err := s.products.GetByID(ctx, l.ProductID)
		if err != nil {
			return nil, err
		}
		if p == nil {
			return nil, apperror.ProductNotFound()
		}
		if !p.IsActive {
			return nil, apperror.ProductInactive()
		}
	}

	// 7) สร้าง StockLine สำหรับต้นทางและปลายทาง
	lines := make([]domain.StockLine, 0, len(in.Lines)*2)

	for _, l := range in.Lines {
		// หักสินค้าออกจากคลังต้นทาง
		lines = append(lines, domain.StockLine{
			ProductID:   l.ProductID,
			WarehouseID: in.FromWarehouseID,
			Change:      -l.Quantity,
		})

		// เพิ่มสินค้าเข้าคลังปลายทาง
		lines = append(lines, domain.StockLine{
			ProductID:   l.ProductID,
			WarehouseID: in.ToWarehouseID,
			Change:      +l.Quantity,
		})
	}

	// 8) เรียงตาม product_id และ warehouse_id
	sort.Slice(lines, func(i, j int) bool {
		if lines[i].ProductID != lines[j].ProductID {
			return lines[i].ProductID < lines[j].ProductID
		}
		return lines[i].WarehouseID < lines[j].WarehouseID
	})

	// 9) บันทึกเอกสาร Transfer
	return s.post(ctx, actor, domain.DocTransfer, lines)
}

func (s *StockService) Adjust(
	ctx context.Context,
	actor *domain.User,
	in AdjustInput,
) (*domain.PostedDocument, error) {

	// 1) ตรวจสอบ Warehouse ID
	if in.WarehouseID == 0 {
		return nil, apperror.Validation("warehouse_id ต้องเป็นจำนวนเต็มบวก")
	}

	// 2) ตรวจสอบจำนวนรายการสินค้า
	if len(in.Lines) < 1 || len(in.Lines) > 100 {
		return nil, apperror.Validation("lines ต้องมี 1-100 บรรทัด")
	}

	// 3) ตรวจสอบ Product ID และ Actual Quantity
	seen := make(map[uint]bool, len(in.Lines))

	for _, l := range in.Lines {
		if l.ProductID == 0 {
			return nil, apperror.Validation("product_id ต้องเป็นจำนวนเต็มบวก")
		}

		if l.ActualQuantity < 0 || l.ActualQuantity > 1_000_000 {
			return nil, apperror.Validation("actual_quantity ต้องอยู่ระหว่าง 0 ถึง 1,000,000")
		}

		if seen[l.ProductID] {
			return nil, apperror.Validation("product_id ซ้ำกันในเอกสารเดียว")
		}

		seen[l.ProductID] = true
	}

	// 4) ตรวจสอบ Warehouse
	wh, err := s.warehouses.GetByID(ctx, in.WarehouseID)
	if err != nil {
		return nil, err
	}
	if wh == nil {
		return nil, apperror.WarehouseNotFound()
	}
	if !wh.IsActive {
		return nil, apperror.WarehouseInactive()
	}

	// 5) ตรวจสอบ Product
	for _, l := range in.Lines {
		p, err := s.products.GetByID(ctx, l.ProductID)
		if err != nil {
			return nil, err
		}
		if p == nil {
			return nil, apperror.ProductNotFound()
		}
		if !p.IsActive {
			return nil, apperror.ProductInactive()
		}
	}

	// 6) เรียง Product ID เพื่อให้ล็อกตามลำดับเดียวกัน
	lines := append([]AdjustLineInput(nil), in.Lines...)

	sort.Slice(lines, func(i, j int) bool {
		return lines[i].ProductID < lines[j].ProductID
	})

	// 7) อ่านยอดเดิม คำนวณ Delta และปรับยอดใน Transaction เดียวกัน
	var result domain.PostedDocument
	var hasChanges bool

	err = s.stock.WithinTx(ctx, func(tx domain.StockRepository) error {
		stockLines := make([]domain.StockLine, 0, len(lines))

		for _, l := range lines {
			currentQuantity, err := tx.GetBalanceForUpdate(
				ctx,
				l.ProductID,
				in.WarehouseID,
			)
			if err != nil {
				return err
			}

			delta := l.ActualQuantity - currentQuantity

			// Delta = 0 ไม่ต้องสร้าง Movement
			if delta == 0 {
				continue
			}

			stockLines = append(stockLines, domain.StockLine{
				ProductID:   l.ProductID,
				WarehouseID: in.WarehouseID,
				Change:      delta,
			})
		}

		// ทุกสินค้า Delta = 0 ไม่สร้างเอกสาร
		if len(stockLines) == 0 {
			return nil
		}

		hasChanges = true

		// สร้างเลขเอกสาร
		docNo, err := tx.GenerateDocumentNumber(ctx, domain.DocAdjust)
		if err != nil {
			return err
		}

		now := time.Now().UTC()

		doc := domain.StockDocument{
			DocNo:     docNo,
			Type:      domain.DocAdjust,
			CreatedBy: actor.ID,
			CreatedAt: now,
		}

		if err := tx.CreateDocument(ctx, &doc); err != nil {
			return err
		}

		movements := make([]domain.StockMovement, 0, len(stockLines))

		for _, l := range stockLines {
			if err := tx.ApplyBalanceChange(
				ctx,
				l.ProductID,
				l.WarehouseID,
				l.Change,
			); err != nil {
				return err
			}

			mv := domain.StockMovement{
				DocumentID:     doc.ID,
				ProductID:      l.ProductID,
				WarehouseID:    l.WarehouseID,
				QuantityChange: l.Change,
				CreatedAt:      now,
			}

			if err := tx.CreateMovement(ctx, &mv); err != nil {
				return err
			}

			movements = append(movements, mv)
		}

		result = domain.PostedDocument{
			Document:  doc,
			Movements: movements,
		}

		return nil
	})

	if err != nil {
		if errors.Is(err, domain.ErrDuplicateDocNo) {
			return nil, apperror.DocNoTaken()
		}
		if errors.Is(err, domain.ErrInsufficientStock) {
			// ปกติ Adjust จากยอดที่ล็อกแล้วไม่ควรเกิดกรณีนี้
			return nil, apperror.Validation("ไม่สามารถปรับยอดสินค้าได้")
		}
		return nil, err
	}

	// ทุกบรรทัดไม่มีการเปลี่ยนแปลง
	if !hasChanges {
		return nil, nil
	}

	return &result, nil
}

// Reverse ย้อนกลับรายการเคลื่อนไหวของเอกสารเดิม
func (s *StockService) Reverse(
	ctx context.Context,
	actor *domain.User,
	documentID uint,
) (*domain.PostedDocument, error) {

	if documentID == 0 {
		return nil, apperror.Validation("document_id ต้องเป็นจำนวนเต็มบวก")
	}

	var result domain.PostedDocument
	now := time.Now().UTC()

	err := s.stock.WithinTx(ctx, func(tx domain.StockRepository) error {

		// 1. ค้นหาเอกสารต้นฉบับ
		original, err := tx.GetDocumentByID(ctx, documentID)
		if err != nil {
			return err
		}

		// 2. ไม่อนุญาตให้ทำ Reversal ซ้ำ
		alreadyReversed, err := tx.IsDocumentReversed(ctx, documentID)
		if err != nil {
			return err
		}
		if alreadyReversed {
			return domain.ErrAlreadyReversed
		}

		// 3. ไม่อนุญาตให้ Reversal เอกสาร Reversal อีกครั้ง
		if original.Type == domain.DocReversal {
			return domain.ErrAlreadyReversed
		}

		// 4. ดึง Movement ทั้งหมดของเอกสารต้นฉบับ
		originalMovements, err := tx.GetMovementsByDocumentID(ctx, documentID)
		if err != nil {
			return err
		}
		if len(originalMovements) == 0 {
			return apperror.Validation("เอกสารนี้ไม่มีรายการเคลื่อนไหวสินค้า")
		}

		// 5. กลับเครื่องหมาย QuantityChange ทุกบรรทัด
		lines := make([]domain.StockLine, 0, len(originalMovements))

		for _, mv := range originalMovements {
			lines = append(lines, domain.StockLine{
				ProductID:   mv.ProductID,
				WarehouseID: mv.WarehouseID,
				Change:      -mv.QuantityChange,
			})
		}

		// 6. เรียงลำดับก่อนล็อก Stock Balance
		sort.Slice(lines, func(i, j int) bool {
			if lines[i].ProductID != lines[j].ProductID {
				return lines[i].ProductID < lines[j].ProductID
			}
			return lines[i].WarehouseID < lines[j].WarehouseID
		})

		// 7. ล็อก Stock Balance ทุกแถวก่อนปรับยอด
		for _, l := range lines {
			if _, err := tx.GetBalanceForUpdate(
				ctx,
				l.ProductID,
				l.WarehouseID,
			); err != nil {
				return err
			}
		}

		// 8. สร้างเลขเอกสาร Reversal
		docNo, err := tx.GenerateDocumentNumber(ctx, domain.DocReversal)
		if err != nil {
			return err
		}

		// 9. สร้างหัวเอกสาร Reversal
		reversesID := original.ID

		doc := domain.StockDocument{
			DocNo:      docNo,
			Type:       domain.DocReversal,
			CreatedBy:  actor.ID,
			CreatedAt:  now,
			ReversesID: &reversesID,
		}

		if err := tx.CreateDocument(ctx, &doc); err != nil {
			return err
		}

		// 10. ปรับยอดและสร้าง Movement ใหม่
		movements := make([]domain.StockMovement, 0, len(lines))

		for _, l := range lines {
			if err := tx.ApplyBalanceChange(
				ctx,
				l.ProductID,
				l.WarehouseID,
				l.Change,
			); err != nil {
				if errors.Is(err, domain.ErrInsufficientStock) {
					return apperror.InsufficientStock(
						l.ProductID,
						l.WarehouseID,
					)
				}
				return err
			}

			mv := domain.StockMovement{
				DocumentID:     doc.ID,
				ProductID:      l.ProductID,
				WarehouseID:    l.WarehouseID,
				QuantityChange: l.Change,
				CreatedAt:      now,
			}

			if err := tx.CreateMovement(ctx, &mv); err != nil {
				return err
			}

			movements = append(movements, mv)
		}

		result = domain.PostedDocument{
			Document:  doc,
			Movements: movements,
		}

		return nil
	})

	if err != nil {
		if errors.Is(err, domain.ErrDocumentNotFound) {
			return nil, apperror.DocumentNotFound()
		}

		if errors.Is(err, domain.ErrAlreadyReversed) {
			return nil, apperror.AlreadyReversed()
		}

		if errors.Is(err, domain.ErrDuplicateDocNo) {
			alreadyReversed, checkErr := s.stock.IsDocumentReversed(
				ctx,
				documentID,
			)
			if checkErr != nil {
				return nil, checkErr
			}

			if alreadyReversed {
				return nil, apperror.AlreadyReversed()
			}

			return nil, apperror.DocNoTaken()
		}

		return nil, err
	}

	return &result, nil
}

func (s *StockService) move(ctx context.Context, actor *domain.User, docType string, sign int, in MoveInput) (*domain.PostedDocument, error) {
	// 1) ตรวจ input
	if in.WarehouseID == 0 {
		return nil, apperror.Validation("warehouse_id ต้องเป็นจำนวนเต็มบวก")
	}
	if len(in.Lines) < 1 || len(in.Lines) > 100 {
		return nil, apperror.Validation("lines ต้องมี 1-100 บรรทัด")
	}
	seen := make(map[uint]bool, len(in.Lines))
	for _, l := range in.Lines {
		if l.ProductID == 0 {
			return nil, apperror.Validation("product_id ต้องเป็นจำนวนเต็มบวก")
		}
		if l.Quantity < 1 || l.Quantity > 1_000_000 {
			return nil, apperror.Validation("quantity ต้องอยู่ระหว่าง 1 ถึง 1,000,000")
		}
		if seen[l.ProductID] {
			return nil, apperror.Validation("product_id ซ้ำกันในเอกสารเดียว")
		}
		seen[l.ProductID] = true
	}

	// 2) ตรวจว่าคลังและสินค้ามีอยู่และเปิดใช้งาน
	wh, err := s.warehouses.GetByID(ctx, in.WarehouseID)
	if err != nil {
		return nil, err
	}
	if wh == nil {
		return nil, apperror.WarehouseNotFound()
	}
	if !wh.IsActive {
		return nil, apperror.WarehouseInactive()
	}
	for _, l := range in.Lines {
		p, err := s.products.GetByID(ctx, l.ProductID)
		if err != nil {
			return nil, err
		}
		if p == nil {
			return nil, apperror.ProductNotFound()
		}
		if !p.IsActive {
			return nil, apperror.ProductInactive()
		}
	}

	// 3) แปลงเป็น StockLine (ใส่เครื่องหมาย) และเรียงตาม product_id เสมอ
	lines := make([]domain.StockLine, 0, len(in.Lines))
	for _, l := range in.Lines {
		lines = append(lines, domain.StockLine{
			ProductID: l.ProductID, WarehouseID: in.WarehouseID, Change: sign * l.Quantity,
		})
	}
	sort.Slice(lines, func(i, j int) bool { return lines[i].ProductID < lines[j].ProductID })

	return s.post(ctx, actor, docType, lines)
}

// post บันทึกเอกสาร + movement + ปรับยอด ใน transaction เดียว
// (Phase 5-6 จะเรียกฟังก์ชันนี้ซ้ำสำหรับโอน/ปรับยอด/กลับรายการ)

func (s *StockService) post(ctx context.Context, actor *domain.User, docType string, lines []domain.StockLine) (*domain.PostedDocument, error) {
	now := time.Now().UTC()
	var result domain.PostedDocument

	err := s.stock.WithinTx(ctx, func(tx domain.StockRepository) error {

		// 1. เรียง ProductID และ WarehouseID เพื่อให้ล็อกตามลำดับเดียวกัน
		sortedLines := append([]domain.StockLine(nil), lines...)

		sort.Slice(sortedLines, func(i, j int) bool {
			if sortedLines[i].ProductID != sortedLines[j].ProductID {
				return sortedLines[i].ProductID < sortedLines[j].ProductID
			}
			return sortedLines[i].WarehouseID < sortedLines[j].WarehouseID
		})

		// 2. ล็อก Stock Balance ทุกแถวก่อนปรับยอด
		for _, l := range sortedLines {
			if _, err := tx.GetBalanceForUpdate(
				ctx,
				l.ProductID,
				l.WarehouseID,
			); err != nil {
				return err
			}
		}

		// 3. สร้างเลขเอกสารอัตโนมัติ
		docNo, err := tx.GenerateDocumentNumber(ctx, docType)
		if err != nil {
			return err
		}

		// 4. สร้างหัวเอกสาร
		doc := domain.StockDocument{
			DocNo:     docNo,
			Type:      docType,
			CreatedBy: actor.ID,
			CreatedAt: now,
		}
		if err := tx.CreateDocument(ctx, &doc); err != nil {
			return err
		}

		// 5. ปรับยอดและสร้าง Movement
		movements := make([]domain.StockMovement, 0, len(sortedLines))

		for _, l := range sortedLines {
			if err := tx.ApplyBalanceChange(
				ctx,
				l.ProductID,
				l.WarehouseID,
				l.Change,
			); err != nil {
				if errors.Is(err, domain.ErrInsufficientStock) {
					return apperror.InsufficientStock(l.ProductID, l.WarehouseID)
				}
				return err
			}

			mv := domain.StockMovement{
				DocumentID:     doc.ID,
				ProductID:      l.ProductID,
				WarehouseID:    l.WarehouseID,
				QuantityChange: l.Change,
				CreatedAt:      now,
			}

			if err := tx.CreateMovement(ctx, &mv); err != nil {
				return err
			}

			movements = append(movements, mv)
		}

		result = domain.PostedDocument{
			Document:  doc,
			Movements: movements,
		}

		return nil
	})

	if err != nil {
		if errors.Is(err, domain.ErrDuplicateDocNo) {
			return nil, apperror.DocNoTaken()
		}
		return nil, err
	}

	return &result, nil
}

func (s *StockService) ListStockBalances(
	ctx context.Context,
	filter domain.StockBalanceFilter,
) ([]domain.StockBalanceView, int64, error) {

	if filter.ProductID != nil && *filter.ProductID == 0 {
		return nil, 0, apperror.Validation("product_id ต้องมากกว่า 0")
	}

	if filter.WarehouseID != nil && *filter.WarehouseID == 0 {
		return nil, 0, apperror.Validation("warehouse_id ต้องมากกว่า 0")
	}

	return s.stock.ListStockBalances(ctx, filter)
}

func (s *StockService) ListStockMovements(
	ctx context.Context,
	filter domain.StockMovementFilter,
) ([]domain.StockMovementView, int64, error) {

	if filter.WarehouseID != nil && *filter.WarehouseID == 0 {
		return nil, 0, apperror.Validation("warehouse_id ต้องมากกว่า 0")
	}

	if filter.From != nil && filter.To != nil && filter.From.After(*filter.To) {
		return nil, 0, apperror.Validation("from ต้องไม่มากกว่า to")
	}

	return s.stock.ListStockMovements(ctx, filter)
}

func (s *StockService) ListLowStock(
	ctx context.Context,
) ([]domain.LowStockView, error) {
	return s.stock.ListLowStock(ctx)
}
