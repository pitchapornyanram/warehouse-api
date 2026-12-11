import { describe, expect, it } from 'vitest'
import { productSchema } from '../schemas/productSchema'
import { z } from 'zod'
import { toFieldErrors, toPathErrors } from './formErrors'

describe('toFieldErrors', () => {
  it('แปลง ZodError เป็น object ที่มี key เป็นชื่อ field', () => {
    const result = productSchema.safeParse({ sku: '', name: '', unit: 'ชิ้น', reorder_point: 0 })
    if (result.success) throw new Error('ข้อมูลนี้ต้องไม่ผ่าน validation')

    expect(toFieldErrors(result.error)).toEqual({
      sku: 'กรุณากรอก SKU',
      name: 'กรุณากรอกชื่อสินค้า',
    })
  })

  it('เก็บเฉพาะข้อความแรกเมื่อ field เดียวมีหลาย error', () => {
    // -1.5 ผิดทั้งเงื่อนไข "จำนวนเต็ม" และ "ไม่น้อยกว่า 0" แต่ต้องแสดงข้อความเดียว
    const result = productSchema.safeParse({ sku: 'P1', name: 'A', unit: 'ชิ้น', reorder_point: -1.5 })
    if (result.success) throw new Error('ข้อมูลนี้ต้องไม่ผ่าน validation')

    const errors = toFieldErrors(result.error)
    expect(Object.keys(errors)).toEqual(['reorder_point'])
    expect(errors.reorder_point).toBe('จุดสั่งซื้อต้องเป็นจำนวนเต็ม')
  })
})

describe('toPathErrors', () => {
  it('ใช้ path เต็มเป็น key เพื่อแยกได้ว่า error อยู่บรรทัดไหน', () => {
    const schema = z.object({
      lines: z.array(z.object({ quantity: z.number().min(1, 'ต้องมากกว่า 0') })),
    })
    const result = schema.safeParse({ lines: [{ quantity: 5 }, { quantity: 0 }] })
    if (result.success) throw new Error('ข้อมูลนี้ต้องไม่ผ่าน validation')

    expect(toPathErrors(result.error)).toEqual({ 'lines.1.quantity': 'ต้องมากกว่า 0' })
  })
})
