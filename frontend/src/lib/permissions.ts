import type { Role } from '../api/types'

// POST/PUT /products เป็น admin เท่านั้น (ตาม API spec)
export function canManageProducts(role: Role | undefined): boolean {
  return role === 'admin'
}