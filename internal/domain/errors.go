package domain

import "errors"

var ErrDuplicateSKU = errors.New("duplicate product SKU")

var ErrDuplicateWarehouseCode = errors.New(
	"duplicate warehouse code",
)

var (
	ErrInsufficientStock = errors.New("insufficient stock")
	ErrDuplicateDocNo    = errors.New("duplicate document number")
	ErrDocumentNotFound  = errors.New("stock document not found")
	ErrAlreadyReversed   = errors.New("stock document already reversed")
)
