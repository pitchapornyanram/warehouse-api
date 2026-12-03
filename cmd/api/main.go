package main

import (
	"log"

	"github.com/gofiber/fiber/v3"

	"github.com/pitchapornyanram/warehouse-api/internal/config"
	"github.com/pitchapornyanram/warehouse-api/internal/handler"
	"github.com/pitchapornyanram/warehouse-api/internal/repository"
)

func main() {
	cfg := config.Load()

	db, err := repository.Connect(cfg)
	if err != nil {
		log.Fatalf("connect db: %v", err)
	}
	_ = db

	app := fiber.New(fiber.Config{
		ErrorHandler: handler.ErrorHandler,
	})
	app.Get("/health", func(c fiber.Ctx) error {
		return c.JSON(fiber.Map{"status": "ok"})
	})

	log.Fatal(app.Listen(":" + cfg.AppPort))
}
