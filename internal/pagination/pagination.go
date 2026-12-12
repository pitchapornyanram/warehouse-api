package pagination

import (
	"strconv"

	"github.com/gofiber/fiber/v3"
	"github.com/pitchapornyanram/warehouse-api/internal/apperror" //เรียกใช้ Error ที่เราสร้างเอง
)

const (
	DefaulPage     = 1
	DefauiPageSize = 20
	MaxPageSize    = 100
)

type Params struct {
	Page     int //ต้องการดูหน้าไหน
	PageSize int //โดยแสดงหน้าละกี่รายการ
}

//คำนวณว่าต้องข้ามกี่รายการ หน้า-1 * 20 
func (p Params) Offset() int { return (p.Page - 1) * p.PageSize }

//อ่านและตรวจค่าจาก URL
func Parse(c fiber.Ctx) (Params, error) {
	page, err := intQuery(c, "page", DefaulPage)
	if err != nil || page < 1 {
		return Params{}, apperror.Validation("page ต้องเป็นจำนวนเต็มบวก")

	}
	size, err := intQuery(c, "page_size", DefauiPageSize)
	if err != nil || size < 1 || size > MaxPageSize {
		return Params{}, apperror.Validation("page_size ต้องเป็นจำนวนเต็มบวก และไม่เกิน 100")
	}

	return Params{Page: page, PageSize: size}, nil
}

//ตัวช่วยอ่านตัวเลขจาก URL
func intQuery(c fiber.Ctx, key string, defaultValue int) (int, error) {
	raw := c.Query(key)
	if raw == "" {
		return defaultValue, nil
	}
	return strconv.Atoi(raw)
}

//T any หมายถึง T สามารถเป็นชนิดข้อมูลใดก็ได้
type Response[T any] struct {
	Data	   []T  `json:"data"` //คือรายการข้อมูลในหน้านั้น
	Page       int  `json:"page"` //คือหน้าปัจจุบัน
	PageSize   int  `json:"page_size"` //คือจำนวนรายการต่อหน้า
	Total	   int64 `json:"total"` //คือจำนวนข้อมูลทั้งหมดที่มีในฐานข้อมูล ไม่ใช่จำนวนข้อมูลที่แสดงในหน้านี้
}

func NewResponse[T any](data []T, p Params, total int64) Response[T] {
	if data == nil {
		data = []T{}
	}
	return Response[T]{
		Data:     data,
		Page:     p.Page,
		PageSize: p.PageSize,
		Total:    total,
	}
}
