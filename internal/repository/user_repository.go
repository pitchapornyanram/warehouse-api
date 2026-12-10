// //ส่วนนี้เป็นชั้นที่เชื่อมระหว่าง Domain กับ PostgreSQL โดยใช้ GORM
package repository

import (
	"context"
	"errors"

	"github.com/pitchapornyanram/warehouse-api/internal/domain"
	"gorm.io/gorm"
)

// type UserModel struct {
// 	ID    uint   `gorm:"primaryKey"`
// 	Name  string `gorm:"type:varchar(200);not null"`
// 	Email string `gorm:"type:varchar(200);not null;uniqueIndex"`
// 	Role  string `gorm:"type:varchar(20);not null;check:chk_users_role,role IN ('admin','staff')"`
// }

// func (UserModel) TableName() string { return "users" }

type userRepository struct {
	db *gorm.DB
}

func NewUserRepository(db *gorm.DB) domain.UserRepository {
	return &userRepository{db: db}
}

func (r *userRepository) GetByID(ctx context.Context, id uint) (*domain.User, error) {
	var m UserModel
	err := r.db.WithContext(ctx).First(&m, id).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil // ไม่พบ ไม่ใช่ error ของระบบ
	}
	if err != nil {
		return nil, err
	}
	return &domain.User{ID: m.ID, Name: m.Name, Email: m.Email, Role: m.Role}, nil
}

func (r *userRepository) GetAll(ctx context.Context) ([]*domain.User, error) {
	var models []UserModel

	err := r.db.WithContext(ctx).
		Order("id ASC").
		Find(&models).Error

	if err != nil {
		return nil, err
	}

	users := make([]*domain.User, 0, len(models))

	for _, m := range models {
		users = append(users, &domain.User{
			ID:    m.ID,
			Name:  m.Name,
			Email: m.Email,
			Role:  m.Role,
		})
	}

	return users, nil
}
