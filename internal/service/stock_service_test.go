package service

import (
	"context"
	"errors"
	"testing"

	"github.com/pitchapornyanram/warehouse-api/internal/apperror"
	"github.com/pitchapornyanram/warehouse-api/internal/domain"
)

// Mock Stock Repository
type mockStockRepository struct {
	domain.StockRepository

	applyBalanceChangeErr error

	withinTxCalled       bool
	applyBalanceCalled   bool
	createMovementCalled int
	isDocumentReversed   bool
	createDocumentCalled int
	getMovementsCalled   int
}

func (m *mockStockRepository) WithinTx(
	ctx context.Context,
	fn func(tx domain.StockRepository) error,
) error {
	m.withinTxCalled = true
	return fn(m)
}

func (m *mockStockRepository) GetBalanceForUpdate(
	ctx context.Context,
	productID, warehouseID uint,
) (int, error) {
	return 5, nil
}

func (m *mockStockRepository) GenerateDocumentNumber(
	ctx context.Context,
	docType string,
) (string, error) {
	return "IS-TEST-001", nil
}

func (m *mockStockRepository) CreateDocument(
	ctx context.Context,
	d *domain.StockDocument,
) error {
	m.createDocumentCalled++
	d.ID = 1
	return nil
}

func (m *mockStockRepository) ApplyBalanceChange(
	ctx context.Context,
	productID, warehouseID uint,
	change int,
) error {
	m.applyBalanceCalled = true
	return m.applyBalanceChangeErr
}

func (m *mockStockRepository) CreateMovement(
	ctx context.Context,
	mv *domain.StockMovement,
) error {
	m.createMovementCalled++
	return nil
}

// Mock Product Repository
type mockProductRepository struct {
	domain.ProductRepository
}

func (m *mockProductRepository) GetByID(
	ctx context.Context,
	id uint,
) (*domain.Product, error) {
	return &domain.Product{
		ID:       id,
		SKU:      "P001",
		Name:     "Test Product",
		IsActive: true,
	}, nil
}

// Mock Warehouse Repository
type mockWarehouseRepository struct {
	domain.WarehouseRepository
}

func (m *mockWarehouseRepository) GetByID(
	ctx context.Context,
	id uint,
) (*domain.Warehouse, error) {
	return &domain.Warehouse{
		ID:       id,
		Code:     "WH-A",
		Name:     "Test Warehouse",
		IsActive: true,
	}, nil
}

func (m *mockStockRepository) GetDocumentByID(
	ctx context.Context,
	documentID uint,
) (*domain.StockDocument, error) {
	return &domain.StockDocument{
		ID:   documentID,
		Type: domain.DocReceive,
	}, nil
}

func (m *mockStockRepository) IsDocumentReversed(
	ctx context.Context,
	documentID uint,
) (bool, error) {
	return m.isDocumentReversed, nil
}

func (m *mockStockRepository) GetMovementsByDocumentID(
	ctx context.Context,
	documentID uint,
) ([]domain.StockMovement, error) {
	m.getMovementsCalled++

	return []domain.StockMovement{
		{
			DocumentID:     documentID,
			ProductID:      1,
			WarehouseID:    1,
			QuantityChange: 10,
		},
	}, nil
}

// Test กรณีเบิกเกินยอด
func TestIssue_InsufficientStock(t *testing.T) {
	// 1. เตรียม Mock Repository
	stockRepo := &mockStockRepository{
		applyBalanceChangeErr: domain.ErrInsufficientStock,
	}

	productRepo := &mockProductRepository{}
	warehouseRepo := &mockWarehouseRepository{}

	// 2. สร้าง StockService
	svc := NewStockService(
		stockRepo,
		productRepo,
		warehouseRepo,
	)

	// 3. เตรียมข้อมูลผู้ใช้
	actor := &domain.User{
		ID:   1,
		Role: domain.RoleStaff,
	}

	// 4. จำลองการเบิกสินค้า 10 ชิ้น
	input := MoveInput{
		WarehouseID: 1,
		Lines: []LineInput{
			{
				ProductID: 1,
				Quantity:  10,
			},
		},
	}

	// 5. เรียก Service
	_, err := svc.Issue(context.Background(), actor, input)

	// 6. ตรวจสอบ Error
	if err == nil {
		t.Fatal("expected error, got nil")
	}

	var appErr *apperror.AppError
	if !errors.As(err, &appErr) {
		t.Fatalf("expected AppError, got %T", err)
	}

	if appErr.Code != "INSUFFICIENT_STOCK" {
		t.Errorf(
			"expected INSUFFICIENT_STOCK, got %s",
			appErr.Code,
		)
	}

	if appErr.HTTPStatus != 409 {
		t.Errorf(
			"expected HTTP status 409, got %d",
			appErr.HTTPStatus,
		)
	}

	// 7. ตรวจสอบว่า Service เรียก Repository จริง
	if !stockRepo.withinTxCalled {
		t.Error("expected WithinTx to be called")
	}

	if !stockRepo.applyBalanceCalled {
		t.Error("expected ApplyBalanceChange to be called")
	}

	if stockRepo.createMovementCalled != 0 {
		t.Error("expected no movement to be created")
	}
}

// Test กรณีโอนไปคลังเดียวกัน
func TestTransfer_SameWarehouse(t *testing.T) {
	stockRepo := &mockStockRepository{}
	productRepo := &mockProductRepository{}
	warehouseRepo := &mockWarehouseRepository{}

	svc := NewStockService(
		stockRepo,
		productRepo,
		warehouseRepo,
	)

	actor := &domain.User{
		ID:   1,
		Role: domain.RoleStaff,
	}

	input := TransferInput{
		FromWarehouseID: 1,
		ToWarehouseID:   1,
		Lines: []LineInput{
			{
				ProductID: 1,
				Quantity:  5,
			},
		},
	}

	_, err := svc.Transfer(context.Background(), actor, input)

	if err == nil {
		t.Fatal("expected validation error, got nil")
	}

	var appErr *apperror.AppError
	if !errors.As(err, &appErr) {
		t.Fatalf("expected AppError, got %T", err)
	}

	if appErr.Code != "VALIDATION_ERROR" {
		t.Errorf("expected VALIDATION_ERROR, got %s", appErr.Code)
	}

	if appErr.HTTPStatus != 400 {
		t.Errorf("expected HTTP status 400, got %d", appErr.HTTPStatus)
	}

	if stockRepo.withinTxCalled {
		t.Error("expected WithinTx not to be called")
	}
}

func TestReverse_AlreadyReversed(t *testing.T) {
	stockRepo := &mockStockRepository{
		isDocumentReversed: true,
	}

	productRepo := &mockProductRepository{}
	warehouseRepo := &mockWarehouseRepository{}

	svc := NewStockService(
		stockRepo,
		productRepo,
		warehouseRepo,
	)

	actor := &domain.User{
		ID:   1,
		Role: domain.RoleStaff,
	}

	_, err := svc.Reverse(
		context.Background(),
		actor,
		1,
	)

	if err == nil {
		t.Fatal("expected already reversed error, got nil")
	}

	var appErr *apperror.AppError
	if !errors.As(err, &appErr) {
		t.Fatalf("expected AppError, got %T", err)
	}

	if appErr.Code != "ALREADY_REVERSED" {
		t.Errorf("expected ALREADY_REVERSED, got %s", appErr.Code)
	}

	if appErr.HTTPStatus != 409 {
		t.Errorf("expected HTTP status 409, got %d", appErr.HTTPStatus)
	}

	if !stockRepo.withinTxCalled {
		t.Error("expected WithinTx to be called")
	}

	if stockRepo.applyBalanceCalled {
		t.Error("expected ApplyBalanceChange not to be called")
	}
}

// Test กรณีรับสินค้าสำเร็จ
func TestReceive_Success(t *testing.T) {
	stockRepo := &mockStockRepository{}
	productRepo := &mockProductRepository{}
	warehouseRepo := &mockWarehouseRepository{}

	svc := NewStockService(
		stockRepo,
		productRepo,
		warehouseRepo,
	)

	actor := &domain.User{
		ID:   1,
		Role: domain.RoleStaff,
	}

	input := MoveInput{
		WarehouseID: 1,
		Lines: []LineInput{
			{
				ProductID: 1,
				Quantity:  10,
			},
		},
	}

	result, err := svc.Receive(context.Background(), actor, input)

	if err != nil {
		t.Fatalf("expected no error, got %v", err)
	}

	if result == nil {
		t.Fatal("expected PostedDocument, got nil")
	}

	if result.Document.ID != 1 {
		t.Errorf("expected document ID 1, got %d", result.Document.ID)
	}

	if !stockRepo.withinTxCalled {
		t.Error("expected WithinTx to be called")
	}

	if stockRepo.createDocumentCalled != 1 {
		t.Errorf(
			"expected CreateDocument to be called once, got %d",
			stockRepo.createDocumentCalled,
		)
	}

	if !stockRepo.applyBalanceCalled {
		t.Error("expected ApplyBalanceChange to be called")
	}

	if stockRepo.createMovementCalled != 1 {
		t.Errorf(
			"expected CreateMovement to be called once, got %d",
			stockRepo.createMovementCalled,
		)
	}
}

// Test กรณีย้อนเอกสารแต่สินค้าไม่เพียงพอ
func TestReverse_InsufficientStock(t *testing.T) {
	stockRepo := &mockStockRepository{
		applyBalanceChangeErr: domain.ErrInsufficientStock,
	}

	productRepo := &mockProductRepository{}
	warehouseRepo := &mockWarehouseRepository{}

	svc := NewStockService(
		stockRepo,
		productRepo,
		warehouseRepo,
	)

	actor := &domain.User{
		ID:   1,
		Role: domain.RoleStaff,
	}

	_, err := svc.Reverse(
		context.Background(),
		actor,
		1,
	)

	if err == nil {
		t.Fatal("expected insufficient stock error, got nil")
	}

	var appErr *apperror.AppError
	if !errors.As(err, &appErr) {
		t.Fatalf("expected AppError, got %T", err)
	}

	if appErr.Code != "INSUFFICIENT_STOCK" {
		t.Errorf(
			"expected INSUFFICIENT_STOCK, got %s",
			appErr.Code,
		)
	}

	if appErr.HTTPStatus != 409 {
		t.Errorf(
			"expected HTTP status 409, got %d",
			appErr.HTTPStatus,
		)
	}

	if stockRepo.getMovementsCalled != 1 {
		t.Errorf(
			"expected GetMovementsByDocumentID once, got %d",
			stockRepo.getMovementsCalled,
		)
	}

	if !stockRepo.applyBalanceCalled {
		t.Error("expected ApplyBalanceChange to be called")
	}

	if stockRepo.createMovementCalled != 0 {
		t.Error("expected no movement to be created")
	}
}
