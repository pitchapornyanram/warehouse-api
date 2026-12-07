package apperror

import "net/http"

type AppError struct {
	Code       string
	Message    string
	HTTPStatus int
}

//*AppError คือชนิดข้อมูลของตัวแปร e ซึ่งเป็น Pointer ไปยัง AppError
//ใช้เมื่อเราเรียก:err.Error() จะได้ข้อความของ error ออกมา
func (e *AppError) Error() string { return e.Code + ": " + e.Message }

func NewAppError(sattus int, code string, message string) *AppError {
	return &AppError{Code: code, Message: message, HTTPStatus: sattus}
}

func Validation(message string) *AppError {
	return NewAppError(http.StatusBadRequest, "VALIDATION_ERROR", message)
}

func Unauthenticated() *AppError {
	return NewAppError(http.StatusUnauthorized, "UNAUTHENTICATED", "ไม่มี X-User-ID หรือไม่พบผู้ใช้")
}

func Forbidden() *AppError {
	return NewAppError(http.StatusForbidden, "FORBIDDEN", "ไม่มีสิทธิ์ทำรายการนี้")
}

func ProductNotFound() *AppError {
	return NewAppError(
		http.StatusNotFound,
		"PRODUCT_NOT_FOUND",
		"ไม่พบสินค้า",
	)
}

func WarehouseNotFound() *AppError {
    return NewAppError(
        http.StatusNotFound,
        "WAREHOUSE_NOT_FOUND",
        "ไม่พบคลังสินค้า",
    )
}

func WarehouseCodeTaken() *AppError {
    return NewAppError(
        http.StatusConflict,
        "WAREHOUSE_CODE_TAKEN",
        "รหัสคลังสินค้านี้มีในระบบแล้ว",
    )
}

// func SKUTaken() *AppError {
//     return NewAppError(
//         http.StatusConflict,
//         "SKU_TAKEN",
//         "SKU นี้มีในระบบแล้ว",
//     )
// }
