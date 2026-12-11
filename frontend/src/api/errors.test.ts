import { describe, expect, it } from 'vitest'
import { ApiError, getErrorField, getErrorMessage, hasErrorCode } from './errors'

const FALLBACK = 'เกิดข้อผิดพลาดที่ไม่คาดคิด กรุณาลองใหม่อีกครั้ง'

describe('getErrorMessage', () => {
  it('แปลง error code จาก backend เป็นข้อความภาษาไทย ไม่ใช่ข้อความจาก server', () => {
    const error = new ApiError(409, 'INSUFFICIENT_STOCK', 'ยอดคงเหลือไม่พอ (product_id=1, warehouse_id=2)')
    const message = getErrorMessage(error)

    expect(message).toBe('ยอดคงเหลือไม่เพียงพอ อาจมีผู้อื่นทำรายการไปก่อน กรุณาตรวจสอบยอดล่าสุด')
    expect(message).not.toContain('product_id')
  })

  it('แปลง 403 FORBIDDEN เป็นข้อความที่ผู้ใช้อ่านเข้าใจ', () => {
    expect(getErrorMessage(new ApiError(403, 'FORBIDDEN', ''))).toBe('คุณไม่มีสิทธิ์ทำรายการนี้')
  })

  it('ใช้ข้อความสำรองเมื่อไม่รู้จัก error code และไม่แสดง code ดิบ', () => {
    const message = getErrorMessage(new ApiError(418, 'SOME_NEW_CODE', 'technical detail'))
    expect(message).toBe(FALLBACK)
    expect(message).not.toContain('SOME_NEW_CODE')
  })

  it('ใช้ข้อความสำรองเมื่อ error ไม่ใช่ ApiError', () => {
    expect(getErrorMessage(new TypeError('Failed to fetch'))).toBe(FALLBACK)
    expect(getErrorMessage(undefined)).toBe(FALLBACK)
  })
})

describe('getErrorField และ hasErrorCode', () => {
  it('ผูก SKU_ALREADY_EXISTS กับช่อง sku', () => {
    expect(getErrorField(new ApiError(409, 'SKU_ALREADY_EXISTS', ''))).toBe('sku')
  })

  it('คืน undefined เมื่อ error ไม่ได้ผูกกับ field ใด', () => {
    expect(getErrorField(new ApiError(403, 'FORBIDDEN', ''))).toBeUndefined()
  })

  it('ตรวจ error code ได้ถูกต้อง', () => {
    const error = new ApiError(409, 'INSUFFICIENT_STOCK', '')
    expect(hasErrorCode(error, 'INSUFFICIENT_STOCK')).toBe(true)
    expect(hasErrorCode(error, 'FORBIDDEN')).toBe(false)
  })
})
