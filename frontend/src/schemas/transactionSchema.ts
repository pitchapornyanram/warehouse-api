import { z } from 'zod'

import type {
  AdjustRequest,
  ReceiveRequest,
  TransferRequest,
} from '../api/types'
import { toPathErrors } from '../lib/formErrors'

// ขอบเขตเดียวกับที่ backend ตรวจ (stock_service.go)
export const MAX_LINES = 100
export const MAX_QUANTITY = 1_000_000

export type TransactionType = 'receive' | 'issue' | 'transfer' | 'adjust'

// ค่าในฟอร์มเป็น string ทั้งหมด (มาจาก <select> และ <input>)
export interface TransactionLineValues {
  productId: string
  quantity: string
}

export interface TransactionFormValues {
  type: TransactionType
  warehouseId: string
  fromWarehouseId: string
  toWarehouseId: string
  lines: TransactionLineValues[]
}

// ผลลัพธ์หลัง validate ผ่าน: พร้อมส่งให้ mutation เรียก API ตามประเภท
export type TransactionVariables =
  | { type: 'receive'; data: ReceiveRequest }
  | { type: 'issue'; data: ReceiveRequest }
  | { type: 'transfer'; data: TransferRequest }
  | { type: 'adjust'; data: AdjustRequest }

const requiredSelect = (message: string) => z.string().min(1, message)

// จำนวนต้องเป็นจำนวนเต็มไม่มีทศนิยม อยู่ระหว่าง min ถึง MAX_QUANTITY
function quantitySchema(min: number) {
  const rangeMessage = `จำนวนต้องอยู่ระหว่าง ${min} ถึง ${MAX_QUANTITY.toLocaleString('th-TH')}`

  return z
    .string()
    .trim()
    .min(1, 'กรุณากรอกจำนวน')
    .regex(/^-?\d+$/, 'จำนวนต้องเป็นจำนวนเต็ม')
    .refine((value) => {
      const quantity = Number(value)
      return quantity >= min && quantity <= MAX_QUANTITY
    }, rangeMessage)
}

// รายการสินค้า: 1–100 บรรทัด, ทุกบรรทัดต้องเลือกสินค้า และห้ามเลือกสินค้าซ้ำ
// (backend ปฏิเสธเอกสารที่มี product_id ซ้ำ จึงดักไว้ก่อนและบอกว่าบรรทัดไหนซ้ำ)
function linesSchema(minQuantity: number) {
  return z
    .array(
      z.object({
        productId: requiredSelect('กรุณาเลือกสินค้า'),
        quantity: quantitySchema(minQuantity),
      }),
    )
    .min(1, 'กรุณาเพิ่มรายการสินค้าอย่างน้อย 1 รายการ')
    .max(MAX_LINES, `เพิ่มรายการสินค้าได้ไม่เกิน ${MAX_LINES} รายการ`)
    .superRefine((lines, ctx) => {
      const seen = new Set<string>()
      lines.forEach((line, index) => {
        if (line.productId === '') return
        if (seen.has(line.productId)) {
          ctx.addIssue({
            code: 'custom',
            message: 'สินค้านี้ถูกเลือกในบรรทัดอื่นแล้ว',
            path: [index, 'productId'],
          })
        }
        seen.add(line.productId)
      })
    })
}

const toQuantityLines = (lines: TransactionLineValues[]) =>
  lines.map((line) => ({
    product_id: Number(line.productId),
    quantity: Number(line.quantity),
  }))

// รับเข้า / เบิกออก: ใช้รูปแบบเดียวกัน
const moveSchema = z
  .object({
    warehouseId: requiredSelect('กรุณาเลือกคลังสินค้า'),
    lines: linesSchema(1),
  })
  .transform(
    (values): ReceiveRequest => ({
      warehouse_id: Number(values.warehouseId),
      lines: toQuantityLines(values.lines),
    }),
  )

const transferSchema = z
  .object({
    fromWarehouseId: requiredSelect('กรุณาเลือกคลังต้นทาง'),
    toWarehouseId: requiredSelect('กรุณาเลือกคลังปลายทาง'),
    lines: linesSchema(1),
  })
  .superRefine((values, ctx) => {
    if (
      values.fromWarehouseId !== '' &&
      values.fromWarehouseId === values.toWarehouseId
    ) {
      ctx.addIssue({
        code: 'custom',
        message: 'คลังปลายทางต้องไม่ใช่คลังเดียวกับคลังต้นทาง',
        path: ['toWarehouseId'],
      })
    }
  })
  .transform(
    (values): TransferRequest => ({
      from_warehouse_id: Number(values.fromWarehouseId),
      to_warehouse_id: Number(values.toWarehouseId),
      lines: toQuantityLines(values.lines),
    }),
  )

// ปรับยอด: กรอกยอดที่ตรวจนับได้จริง จึงเป็น 0 ได้
const adjustSchema = z
  .object({
    warehouseId: requiredSelect('กรุณาเลือกคลังสินค้า'),
    lines: linesSchema(0),
  })
  .transform(
    (values): AdjustRequest => ({
      warehouse_id: Number(values.warehouseId),
      lines: values.lines.map((line) => ({
        product_id: Number(line.productId),
        actual_quantity: Number(line.quantity),
      })),
    }),
  )

export type ParseTransactionResult =
  | { success: true; variables: TransactionVariables }
  | { success: false; errors: Record<string, string> }

// เลือก schema ตามประเภท แล้วคืน request ที่พร้อมส่ง หรือ error รายช่อง
// key ของ error เป็น path เช่น 'warehouseId', 'toWarehouseId', 'lines.1.quantity'
export function parseTransactionForm(
  values: TransactionFormValues,
): ParseTransactionResult {
  switch (values.type) {
    case 'receive':
    case 'issue': {
      const result = moveSchema.safeParse(values)
      return result.success
        ? { success: true, variables: { type: values.type, data: result.data } }
        : { success: false, errors: toPathErrors(result.error) }
    }
    case 'transfer': {
      const result = transferSchema.safeParse(values)
      return result.success
        ? { success: true, variables: { type: 'transfer', data: result.data } }
        : { success: false, errors: toPathErrors(result.error) }
    }
    case 'adjust': {
      const result = adjustSchema.safeParse(values)
      return result.success
        ? { success: true, variables: { type: 'adjust', data: result.data } }
        : { success: false, errors: toPathErrors(result.error) }
    }
  }
}
