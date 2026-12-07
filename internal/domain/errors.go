package domain

import "errors"

var ErrDuplicateSKU = errors.New("duplicate sku")

var ErrDuplicateWarehouseCode = errors.New(
    "duplicate warehouse code",
)