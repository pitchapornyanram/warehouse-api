//จัดการ Error ที่เกิดขึ้นใน API แล้วแปลงให้เป็นรูปแบบ Response เดียวกันก่อนส่งกลับไปให้ผู้เรียก API
package handler

import (
	"errors" //	ตรวจสอบว่า Error ที่ได้รับเป็น Error ประเภทที่เราต้องการหรือไม่
	"log" //บันทึกรายละเอียด Error ไว้ให้ Developer ตรวจสอบ
	"net/http" //ใช้เรียกค่ารหัส HTTP เช่น 404, 405

	"github.com/gofiber/fiber/v3" //ใช้จัดการ Request และ Response ของ Fiber

	"github.com/pitchapornyanram/warehouse-api/internal/apperror" //เรียกใช้ Error ที่เราสร้างเอง
)

//วางไว้ก่อน ต้องกลับมาทำใหม่
func ErrorHandler(c fiber.Ctx, err error) error {
	var appErr *apperror.AppError
	if errors.As(err, &appErr) { //ตรวจสอบชนิดของ Error
		return write(c, appErr.HTTPStatus, appErr.Code, appErr.Message)
	}

	var fiberErr *fiber.Error // error ที่ Fiber สร้างเอง เช่น route ไม่มี
	if errors.As(err, &fiberErr) {
		switch fiberErr.Code {
		case http.StatusNotFound:
			return write(c, 404, "NOT_FOUND", "ไม่พบ endpoint ที่เรียก")
		case http.StatusMethodNotAllowed:
			return write(c, 405, "METHOD_NOT_ALLOWED", "ไม่รองรับ method นี้")
		}
		return write(c, fiberErr.Code, "BAD_REQUEST", fiberErr.Message)
	}

	log.Printf("unexpected error: %v", err) // รายละเอียดจริงเก็บใน log
	return write(c, 500, "INTERNAL_ERROR", "เกิดข้อผิดพลาดภายในระบบ") // ไม่ส่งรายละเอียดให้ client
}

func write(c fiber.Ctx, status int, code, message string) error {
	return c.Status(status).JSON(fiber.Map{
		"error": fiber.Map{"code": code, "message": message},
	})
}