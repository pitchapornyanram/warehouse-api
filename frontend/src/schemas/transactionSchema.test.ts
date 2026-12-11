import { describe, expect, it } from 'vitest'
import { parseTransactionForm, type TransactionFormValues } from './transactionSchema'

// ค่าเริ่มต้นของฟอร์ม ให้แต่ละ test override เฉพาะส่วนที่สนใจ
function form(overrides: Partial<TransactionFormValues>): TransactionFormValues {
  return {
    type: 'receive',
    warehouseId: '1',
    fromWarehouseId: '',
    toWarehouseId: '',
    lines: [{ productId: '1', quantity: '10' }],
    ...overrides,
  }
}

// ดึง error ออกมา (ถ้าผ่าน validation ถือว่า test ผิด)
function errorsOf(values: TransactionFormValues): Record<string, string> {
  const result = parseTransactionForm(values)
  if (result.success) throw new Error('ข้อมูลนี้ต้องไม่ผ่าน validation')
  return result.errors
}

describe('parseTransactionForm: ข้อมูลถูกต้องแปลงเป็น request ตาม API spec', () => {
  it('รับเข้า', () => {
    expect(parseTransactionForm(form({ type: 'receive' }))).toEqual({
      success: true,
      variables: {
        type: 'receive',
        data: { warehouse_id: 1, lines: [{ product_id: 1, quantity: 10 }] },
      },
    })
  })

  it('เบิกออก', () => {
    const result = parseTransactionForm(form({ type: 'issue' }))
    expect(result.success && result.variables.type).toBe('issue')
  })

  it('โอนระหว่างคลัง', () => {
    expect(
      parseTransactionForm(
        form({ type: 'transfer', warehouseId: '', fromWarehouseId: '1', toWarehouseId: '2' }),
      ),
    ).toEqual({
      success: true,
      variables: {
        type: 'transfer',
        data: {
          from_warehouse_id: 1,
          to_warehouse_id: 2,
          lines: [{ product_id: 1, quantity: 10 }],
        },
      },
    })
  })

  it('ปรับยอดใช้ actual_quantity และยอมให้เป็น 0', () => {
    expect(
      parseTransactionForm(form({ type: 'adjust', lines: [{ productId: '1', quantity: '0' }] })),
    ).toEqual({
      success: true,
      variables: {
        type: 'adjust',
        data: { warehouse_id: 1, lines: [{ product_id: 1, actual_quantity: 0 }] },
      },
    })
  })
})

describe('parseTransactionForm: error อยู่ที่ช่องที่ผิด', () => {
  it('ไม่เลือกคลังและสินค้า', () => {
    expect(
      errorsOf(form({ warehouseId: '', lines: [{ productId: '', quantity: '1' }] })),
    ).toEqual({
      warehouseId: 'กรุณาเลือกคลังสินค้า',
      'lines.0.productId': 'กรุณาเลือกสินค้า',
    })
  })

  it('โอนคลังเดียวกัน: error อยู่ที่ช่องคลังปลายทาง', () => {
    const errors = errorsOf(
      form({ type: 'transfer', fromWarehouseId: '1', toWarehouseId: '1' }),
    )
    expect(errors.toWarehouseId).toBe('คลังปลายทางต้องไม่ใช่คลังเดียวกับคลังต้นทาง')
  })

  it('เลือกสินค้าซ้ำ: error อยู่ที่บรรทัดที่ซ้ำ ไม่ใช่บรรทัดแรก', () => {
    const errors = errorsOf(
      form({
        lines: [
          { productId: '1', quantity: '1' },
          { productId: '2', quantity: '1' },
          { productId: '1', quantity: '1' },
        ],
      }),
    )
    expect(errors).toEqual({ 'lines.2.productId': 'สินค้านี้ถูกเลือกในบรรทัดอื่นแล้ว' })
  })

  it('จำนวน 0 ใช้ไม่ได้กับเบิกออก แต่ใช้ได้กับปรับยอด', () => {
    const issueErrors = errorsOf(form({ type: 'issue', lines: [{ productId: '1', quantity: '0' }] }))
    expect(issueErrors['lines.0.quantity']).toMatch(/จำนวนต้องอยู่ระหว่าง 1 ถึง/)

    const adjust = parseTransactionForm(
      form({ type: 'adjust', lines: [{ productId: '1', quantity: '0' }] }),
    )
    expect(adjust.success).toBe(true)
  })

  it.each([
    ['ว่าง', '', 'กรุณากรอกจำนวน'],
    ['ทศนิยม', '1.5', 'จำนวนต้องเป็นจำนวนเต็ม'],
    ['ติดลบ', '-3', 'จำนวนต้องอยู่ระหว่าง 1 ถึง 1,000,000'],
    ['เกิน 1,000,000', '1000001', 'จำนวนต้องอยู่ระหว่าง 1 ถึง 1,000,000'],
  ])('จำนวน%sไม่ผ่าน', (_label, quantity, message) => {
    const errors = errorsOf(form({ lines: [{ productId: '1', quantity }] }))
    expect(errors['lines.0.quantity']).toBe(message)
  })

  it('ไม่มีรายการสินค้าเลย', () => {
    expect(errorsOf(form({ lines: [] })).lines).toBe(
      'กรุณาเพิ่มรายการสินค้าอย่างน้อย 1 รายการ',
    )
  })
})
