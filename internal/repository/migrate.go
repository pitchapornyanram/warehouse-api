package repository

import (
	"context"
	"fmt"

	"github.com/pitchapornyanram/warehouse-api/internal/domain"
	"gorm.io/gorm"
)

func Migrate(ctx context.Context, db *gorm.DB) error {
	db = db.WithContext(ctx)

	if err := db.AutoMigrate(
		&UserModel{},
		&ProductModel{},
		&WarehouseModel{},
		&StockBalanceModel{},
		&StockDocumentModel{},
		&StockMovementModel{},
	); err != nil {
		return err
	}

	// Sequence สำหรับสร้างเลขเอกสารแยกตามประเภท
	documentSequences := []string{
		"stock_receive_seq",
		"stock_issue_seq",
		"stock_transfer_seq",
		"stock_adjust_seq",
		"stock_reversal_seq",
	}

	for _, sequence := range documentSequences {
		// ชื่อ Sequence เป็นชื่อ object ใช้ placeholder (?) ไม่ได้
		// จึงใช้เฉพาะชื่อจากรายการคงที่ด้านบน ไม่รับค่าจากผู้ใช้
		query := "CREATE SEQUENCE IF NOT EXISTS " + sequence + " START WITH 1"

		if err := db.Exec(query).Error; err != nil {
			return err
		}
	}

	return nil
}

// InitializeDocumentSequences ปรับ Sequence ให้ต่อจากเลขเอกสารที่มีอยู่จริง
func InitializeDocumentSequences(ctx context.Context, db *gorm.DB) error {
	docTypes := []string{
		domain.DocReceive,
		domain.DocIssue,
		domain.DocTransfer,
		domain.DocAdjust,
		domain.DocReversal,
	}

	for _, docType := range docTypes {
		seq, err := getDocumentSequence(docType)
		if err != nil {
			return err
		}

		var lockKey int64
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

		err = db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
			// ใช้ Lock เดียวกับ GenerateDocumentNumber
			if err := tx.Exec(
				"SELECT pg_advisory_xact_lock(?)",
				lockKey,
			).Error; err != nil {
				return err
			}

			pattern := "^" + seq.Prefix + "-([0-9]+)$"

			// อ่านเลขเอกสารสูงสุดที่มีอยู่ในฐานข้อมูล
			var maxNumber int64
			if err := tx.Raw(
				`SELECT COALESCE(
					MAX(substring(doc_no FROM ?)::BIGINT),
					0
				)
				FROM stock_documents
				WHERE doc_no ~ ?`,
				pattern, pattern,
			).Scan(&maxNumber).Error; err != nil {
				return err
			}

			// อ่านสถานะปัจจุบันของ Sequence
			var state struct {
				LastValue int64 `gorm:"column:last_value"`
				IsCalled  bool  `gorm:"column:is_called"`
			}

			// ชื่อ Sequence อยู่หลัง FROM จึงเป็นชื่อ object ใช้ placeholder (?) ไม่ได้
			// seq.Sequence มาจาก getDocumentSequence ซึ่งคืนได้เฉพาะชื่อคงที่ในโค้ด
			query := fmt.Sprintf(
				"SELECT last_value, is_called FROM %s",
				seq.Sequence,
			)

			if err := tx.Raw(query).Scan(&state).Error; err != nil {
				return err
			}

			// ถ้า Sequence เคยถูกเรียกแล้ว ให้รักษาเลขที่เคยจองไว้
			currentNumber := int64(0)
			if state.IsCalled {
				currentNumber = state.LastValue
			}

			// ปรับ Sequence เฉพาะเมื่อข้อมูลเดิมมีเลขมากกว่า
			if maxNumber > currentNumber {
				if err := tx.Exec(
					"SELECT setval(?::regclass, ?, true)",
					seq.Sequence,
					maxNumber,
				).Error; err != nil {
					return err
				}
			}

			return nil
		})

		if err != nil {
			return fmt.Errorf(
				"initialize %s sequence: %w",
				docType,
				err,
			)
		}
	}

	return nil
}
