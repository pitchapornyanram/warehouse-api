package main

import (
	"context"
	"log"

	"github.com/gofiber/fiber/v3"

	"github.com/pitchapornyanram/warehouse-api/internal/apperror"
	"github.com/pitchapornyanram/warehouse-api/internal/config"
	"github.com/pitchapornyanram/warehouse-api/internal/domain"
	"github.com/pitchapornyanram/warehouse-api/internal/handler"
	"github.com/pitchapornyanram/warehouse-api/internal/middleware"
	"github.com/pitchapornyanram/warehouse-api/internal/repository"
)

func main() {
	cfg := config.Load()

	db, err := repository.Connect(cfg)
	if err != nil {
		log.Fatalf("connect db: %v", err)
	}
	_ = db
	if err := repository.Migrate(db); err != nil {
		log.Fatalf("migrate: %v", err)
	}
	if err := repository.Seed(context.Background(), db); err != nil {
		log.Fatalf("seed: %v", err)
	}

	app := fiber.New(fiber.Config{
		ErrorHandler: handler.ErrorHandler,
	})
	app.Get("/health", handler.Health) // ไม่ต้องผ่าน auth เพื่อให้ตรวจระบบได้

	userRepo := repository.NewUserRepository(db)
	api := app.Group(
		"/api/v1",
		middleware.Auth(userRepo),
	)
	api.Get("/profile", func(c fiber.Ctx) error {
		user, ok := c.Locals("user").(*domain.User)
		if !ok {
			return apperror.Unauthenticated()
		}

		return c.JSON(fiber.Map{
			"id":    user.ID,
			"name":  user.Name,
			"email": user.Email,
			"role":  user.Role,
		})
	})

	// เริ่ม Server (ควรอยู่ท้ายสุด)
	log.Fatal(app.Listen(":" + cfg.AppPort))

}
