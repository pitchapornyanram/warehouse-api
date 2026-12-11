import type { LowStockItem, StockBalance } from '../api/types'

// หายอดของสินค้าในคลังที่ระบุจากผลของ GET /stock-balances/
// ถ้าไม่มีแถว แปลว่าสินค้านี้ยังไม่เคยมีของเข้าคลังนี้ ยอดจึงเป็น 0
export function getAvailableQuantity(
  balances: StockBalance[],
  productId: number,
  warehouseId: number,
): number {
  const row = balances.find(
    (balance) =>
      balance.product_id === productId && balance.warehouse_id === warehouseId,
  )
  return row?.quantity ?? 0
}

export interface QuantityLineInput {
  productId: string
  quantity: string
}

// รวมจำนวนของทุกบรรทัดที่เป็นสินค้าเดียวกัน (key = product id)
// ใช้เทียบกับยอดคงเหลือ เพราะ 2 บรรทัดสินค้าเดียวกันเบิกจากยอดก้อนเดียวกัน
// บรรทัดที่ยังไม่เลือกสินค้าหรือจำนวนไม่ใช่ตัวเลขบวกจะถูกข้าม
export function sumQuantityByProduct(
  lines: QuantityLineInput[],
): Map<number, number> {
  const totals = new Map<number, number>()

  for (const line of lines) {
    const productId = Number(line.productId)
    const quantity = Number(line.quantity)

    if (!Number.isInteger(productId) || productId <= 0) continue
    if (!Number.isFinite(quantity) || quantity <= 0) continue

    totals.set(productId, (totals.get(productId) ?? 0) + quantity)
  }

  return totals
}

// แปลงผลของ GET /low-stock/ เป็น Map (key = product id) เพื่อเช็กทีละแถวได้เร็ว
// เกณฑ์ "ต่ำกว่าจุดสั่งซื้อ" (ยอดรวมทุกคลัง < จุดสั่งซื้อ) ตัดสินที่ backend ที่เดียว
// frontend แค่ใช้ผลลัพธ์ หน้ายอดคงเหลือกับรายงานจึงตรงกันเสมอ
export function toLowStockLookup(
  items: LowStockItem[],
): Map<number, LowStockItem> {
  return new Map(items.map((item) => [item.product_id, item]))
}

// จำนวนที่ขาด = จุดสั่งซื้อ - ยอดรวมทุกคลัง (ไม่ติดลบ)
export function getShortage(
  item: Pick<LowStockItem, 'reorder_point' | 'total_quantity'>,
): number {
  return Math.max(0, item.reorder_point - item.total_quantity)
}
