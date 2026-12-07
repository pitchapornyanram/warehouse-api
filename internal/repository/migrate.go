package repository

import "gorm.io/gorm"

func Migrate(db *gorm.DB) error {
	if err := db.AutoMigrate(
		// ใส่ Model ทั้ง 6 ตัวที่โปรเจกต์ใช้อยู่
		&UserModel{},
		&ProductModel{},
		&WarehouseModel{},
		&StockBalanceModel{},
		&StockDocumentModel{},
		&StockMovementModel{},
	); err != nil {
		return err
	}
	if err := db.Exec(
		"CREATE SEQUENCE IF NOT EXISTS product_sku_seq START WITH 1000",
	).Error; err != nil {
		return err
	}

	return nil
}
