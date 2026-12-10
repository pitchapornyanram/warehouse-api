package handler

import (
	"github.com/gofiber/fiber/v3"
	"github.com/pitchapornyanram/warehouse-api/internal/service"
)

type UserHandler struct {
	svc *service.UserService
}

func NewUserHandler(svc *service.UserService) *UserHandler {
	return &UserHandler{svc: svc}
}

func (h *UserHandler) List(c fiber.Ctx) error {
	users, err := h.svc.GetAll(c.Context())
	if err != nil {
		return err
	}

	data := make([]fiber.Map, 0, len(users))

	for _, user := range users {
		data = append(data, fiber.Map{
			"id":    user.ID,
			"name":  user.Name,
			"email": user.Email,
			"role":  user.Role,
		})
	}

	return c.JSON(fiber.Map{
		"data": data,
	})
}
