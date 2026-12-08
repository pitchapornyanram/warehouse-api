package middleware

import (
	"strconv"

	"github.com/gofiber/fiber/v3"
	"github.com/pitchapornyanram/warehouse-api/internal/apperror"
	"github.com/pitchapornyanram/warehouse-api/internal/domain"
)

const userKey = "user"

func Auth(users domain.UserRepository) fiber.Handler {
	return func(c fiber.Ctx) error {
		rew := c.Get("X-User-Id")
		//แปลง String ให้เป็นเลขจำนวนเต็มแบบไม่มีเครื่องหมาย
		id, err := strconv.ParseUint(rew, 10, 64)
		if err != nil {
			return apperror.Unauthenticated()
		}
		user, err := users.GetByID(c.Context(), uint(id))
		if err != nil {
			return err
		}
		if user == nil {
			return apperror.Unauthenticated()
		}
		/*Locals() เป็นวิธีเก็บข้อมูลไว้ใน Context ของ Request ปัจจุบัน 
		เพื่อให้ Handler หรือ Middleware ตัวถัดไปสามารถเรียกใช้ได้*/
		c.Locals(userKey, user)
		return c.Next()
	}
}
//...สามารถส่ง String เข้ามาได้หลายค่า
func RequireRole(roles ...string) fiber.Handler {
	return func(c fiber.Ctx) error {
		user, ok := c.Locals(userKey).(*domain.User)
		if !ok || user == nil {
			return apperror.Unauthenticated()
		}
		for _, r := range roles {
			if user.Role == r {
				return c.Next()
			}
		}
		return apperror.Forbidden()
	}
}

func CurrentUser(c fiber.Ctx) *domain.User {
	u, _ := c.Locals(userKey).(*domain.User)
	return u
}