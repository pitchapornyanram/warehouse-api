
import { z } from 'zod'

export const productSchema = z.object({
  sku: z.string().trim().min(1, 'กรุณากรอก SKU'),
  name: z.string().trim().min(1, 'กรุณากรอกชื่อสินค้า'),
  unit: z.string().trim().min(1, 'กรุณากรอกหน่วยนับ'),
  reorder_point: z
    .number({
      error: 'กรุณากรอกจุดสั่งซื้อ',
    })
    .int('จุดสั่งซื้อต้องเป็นจำนวนเต็ม')
    .min(0, 'จุดสั่งซื้อต้องไม่น้อยกว่า 0'),
})

export const editProductSchema = productSchema.extend({
  is_active: z.boolean(),
})

export type ProductFormValues = z.infer<typeof productSchema>
export type EditProductFormValues = z.infer<typeof editProductSchema>
