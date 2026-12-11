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
	"github.com/pitchapornyanram/warehouse-api/internal/service"
)

func main() {
	// 1. โหลด Config
	cfg := config.Load()

	// 2. เชื่อมต่อ Database
	db, err := repository.Connect(cfg)
	if err != nil {
		log.Fatalf("connect db: %v", err)
	}
	_ = db

	// 3. Migration
	if err := repository.Migrate(context.Background(), db); err != nil {
		log.Fatalf("migrate: %v", err)
	}
	if err := repository.Seed(context.Background(), db); err != nil {
		log.Fatalf("seed: %v", err)
	}
	if err := repository.InitializeDocumentSequences(context.Background(), db); err != nil {
		log.Fatalf("initialize document sequences: %v", err)
	}

	// 4. สร้าง Fiber
	app := fiber.New(fiber.Config{
		ErrorHandler: handler.ErrorHandler,
	})
	// 5. Health Route
	app.Get("/health", handler.Health) // ไม่ต้องผ่าน auth เพื่อให้ตรวจระบบได้

	// 6. สร้าง User Repository
	userRepo := repository.NewUserRepository(db)

	// 7. สร้าง User Service และ Handler
	userSvc := service.NewUserService(userRepo)
	userHandler := handler.NewUserHandler(userSvc)

	// 8. Public Route: ไม่ต้องผ่าน Authentication
	app.Get("/api/v1/users", userHandler.List)

	// 9. Protected Route: ต้องผ่าน Authentication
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

	/* 7. สร้าง Product Repository / สร้าง Product Service / สร้าง Product Handler  */
	productRepo := repository.NewProductRepository(db)
	productSvc := service.NewProductService(productRepo)
	productHandler := handler.NewProductHandler(productSvc)
	//สร้าง Product Routes
	products := api.Group("/products")
	products.Get(
		"/",
		middleware.RequireRole(domain.RoleAdmin, domain.RoleStaff),
		productHandler.List,
	)

	products.Get(
		"/:id",
		middleware.RequireRole(domain.RoleAdmin, domain.RoleStaff),
		productHandler.Get,
	)

	products.Post(
		"/",
		middleware.RequireRole(domain.RoleAdmin),
		productHandler.Create,
	)

	products.Put(
		"/:id",
		middleware.RequireRole(domain.RoleAdmin),
		productHandler.Update,
	)

	warehouseRepo := repository.NewWarehouseRepository(db)
	warehouseSvc := service.NewWarehouseService(warehouseRepo)
	warehouseHandler := handler.NewWarehouseHandler(warehouseSvc)
	warehouses := api.Group("/warehouses")
	warehouses.Get(
		"/",
		middleware.RequireRole(domain.RoleAdmin, domain.RoleStaff),
		warehouseHandler.List,
	)

	warehouses.Get(
		"/:id",
		middleware.RequireRole(domain.RoleAdmin, domain.RoleStaff),
		warehouseHandler.Get,
	)

	warehouses.Post(
		"/",
		middleware.RequireRole(domain.RoleAdmin),
		warehouseHandler.Create,
	)

	warehouses.Put(
		"/:id",
		middleware.RequireRole(domain.RoleAdmin),
		warehouseHandler.Update,
	)

	stockRepo := repository.NewStockRepository(db)
	stockSvc := service.NewStockService(stockRepo, productRepo, warehouseRepo)
	stockHandler := handler.NewStockHandler(stockSvc)
	txGroup := api.Group("/transactions", middleware.RequireRole(domain.RoleAdmin, domain.RoleStaff))
	txGroup.Post("/receive", stockHandler.Receive)
	txGroup.Post("/issue", stockHandler.Issue)
	txGroup.Post("/transfer", stockHandler.Transfer)
	txGroup.Post("/adjust", stockHandler.Adjust)
	txGroup.Post("/:id/reversal", stockHandler.Reverse)

	balanceGroup := api.Group("/stock-balances", middleware.RequireRole(domain.RoleAdmin, domain.RoleStaff))
	balanceGroup.Get("/", stockHandler.ListBalances)

	movementGroup := api.Group("/movements", middleware.RequireRole(domain.RoleAdmin, domain.RoleStaff))
	movementGroup.Get("/", stockHandler.ListMovements)

	lowStockGroup := api.Group(
		"/low-stock",
		middleware.RequireRole(domain.RoleAdmin, domain.RoleStaff),
	)
	lowStockGroup.Get("/", stockHandler.ListLowStock)

	// เริ่ม Server (ควรอยู่ท้ายสุด)
	log.Fatal(app.Listen(":" + cfg.AppPort))

}
