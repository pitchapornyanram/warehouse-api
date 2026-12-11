import { describe, expect, it } from 'vitest'
import { productSchema } from './productSchema'

const validProduct = {
  sku: 'P001',
  name: 'สินค้า A',
  unit: 'ชิ้น',
  reorder_point: 10,
}

// ดึงข้อความ error แรกของ field ที่ระบุ (ใช้ตรวจว่าแสดงข้อความภาษาไทยถูกต้อง)
function firstErrorOf(input: unknown, field: string): string | undefined {
  const result = productSchema.safeParse(input)
  if (result.success) return undefined
  return result.error.issues.find((issue) => issue.path[0] === field)?.message
}

describe('productSchema', () => {
  it('ผ่านเมื่อข้อมูลครบและถูกต้อง', () => {
    expect(productSchema.safeParse(validProduct).success).toBe(true)
  })

  it('ตัดช่องว่างหน้า-หลังออกก่อนส่ง', () => {
    const result = productSchema.parse({ ...validProduct, sku: '  P001  ' })
    expect(result.sku).toBe('P001')
  })

  it('ไม่ผ่านเมื่อ SKU ว่าง หรือมีแต่ช่องว่าง', () => {
    expect(firstErrorOf({ ...validProduct, sku: '' }, 'sku')).toBe('กรุณากรอก SKU')
    expect(firstErrorOf({ ...validProduct, sku: '   ' }, 'sku')).toBe('กรุณากรอก SKU')
  })

  it('ไม่ผ่านเมื่อจุดสั่งซื้อติดลบ', () => {
    expect(firstErrorOf({ ...validProduct, reorder_point: -1 }, 'reorder_point')).toBe(
      'จุดสั่งซื้อต้องไม่น้อยกว่า 0',
    )
  })

  it('ไม่ผ่านเมื่อจุดสั่งซื้อเป็นทศนิยม', () => {
    expect(firstErrorOf({ ...validProduct, reorder_point: 1.5 }, 'reorder_point')).toBe(
      'จุดสั่งซื้อต้องเป็นจำนวนเต็ม',
    )
  })
})
