
export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, serverMessage: string) {
    super(serverMessage)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

const FALLBACK = 'เกิดข้อผิดพลาดที่ไม่คาดคิด กรุณาลองใหม่อีกครั้ง'

const ERROR_MESSAGES: Record<string, string> = {
  VALIDATION_ERROR: 'ข้อมูลที่กรอกไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง',
  UNAUTHENTICATED: 'ไม่พบผู้ใช้งาน กรุณาเลือกผู้ใช้จากเมนูด้านบน',
  FORBIDDEN: 'คุณไม่มีสิทธิ์ทำรายการนี้',
  PRODUCT_NOT_FOUND: 'ไม่พบสินค้าที่ระบุ',
  WAREHOUSE_NOT_FOUND: 'ไม่พบคลังสินค้าที่ระบุ',
  DOCUMENT_NOT_FOUND: 'ไม่พบเอกสารที่ระบุ',
  NOT_FOUND: 'ไม่พบข้อมูลที่ต้องการ',
  METHOD_NOT_ALLOWED: 'ไม่สามารถดำเนินการนี้ได้',
  SKU_ALREADY_EXISTS: 'รหัสสินค้า (SKU) นี้ถูกใช้แล้ว',
  WAREHOUSE_CODE_TAKEN: 'รหัสคลังนี้ถูกใช้แล้ว',
  INSUFFICIENT_STOCK: 'ยอดคงเหลือไม่เพียงพอ อาจมีผู้อื่นทำรายการไปก่อน กรุณาตรวจสอบยอดล่าสุด',
  DOC_NO_TAKEN: 'เลขที่เอกสารซ้ำ กรุณาลองอีกครั้ง',
  PRODUCT_INACTIVE: 'สินค้านี้ถูกปิดใช้งาน',
  WAREHOUSE_INACTIVE: 'คลังนี้ถูกปิดใช้งาน',
  ALREADY_REVERSED: 'รายการนี้ถูกกลับรายการไปแล้วหรือเป็นรายการกลับรายการ จึงกลับซ้ำไม่ได้',
  BAD_REQUEST: 'คำขอไม่ถูกต้อง',
  INTERNAL_ERROR: 'ระบบขัดข้อง กรุณาลองใหม่อีกครั้ง',
  NETWORK_ERROR: 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาตรวจสอบการเชื่อมต่อแล้วลองใหม่',
  UNKNOWN_ERROR: FALLBACK,
}

const FIELD_BY_CODE: Record<string, string> = {
  SKU_ALREADY_EXISTS: 'sku',
  WAREHOUSE_CODE_TAKEN: 'code',
}

export function getErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    return ERROR_MESSAGES[err.code] ?? FALLBACK
  }

  return FALLBACK
}

export function getErrorField(err: unknown): string | undefined {
  return err instanceof ApiError ? FIELD_BY_CODE[err.code] : undefined
}

export function hasErrorCode(err: unknown, code: string): boolean {
  return err instanceof ApiError && err.code === code
}
