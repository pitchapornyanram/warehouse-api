import { describe, expect, it } from 'vitest'
import type { LowStockItem, StockBalance } from '../api/types'
import {
  getAvailableQuantity,
  getShortage,
  sumQuantityByProduct,
  toLowStockLookup,
} from './stock'

function balance(productId: number, warehouseId: number, quantity: number): StockBalance {
  return {
    product_id: productId,
    product_sku: `P${productId}`,
    product_name: `สินค้า ${productId}`,
    unit: 'ชิ้น',
    warehouse_id: warehouseId,
    warehouse_code: `WH-${warehouseId}`,
    warehouse_name: `คลัง ${warehouseId}`,
    quantity,
    reorder_point: 10,
  }
}

describe('getAvailableQuantity', () => {
  it('คืนยอดของสินค้าในคลังที่ตรงกัน', () => {
    const balances = [balance(1, 1, 40), balance(1, 2, 5)]
    expect(getAvailableQuantity(balances, 1, 2)).toBe(5)
  })

  it('คืน 0 เมื่อไม่มีแถว (สินค้ายังไม่เคยเข้าคลังนี้)', () => {
    expect(getAvailableQuantity([], 1, 1)).toBe(0)
    expect(getAvailableQuantity([balance(2, 1, 40)], 1, 1)).toBe(0)
  })
})

describe('sumQuantityByProduct', () => {
  it('รวมจำนวนของบรรทัดที่เป็นสินค้าเดียวกัน', () => {
    const totals = sumQuantityByProduct([
      { productId: '1', quantity: '3' },
      { productId: '2', quantity: '4' },
      { productId: '1', quantity: '5' },
    ])
    expect(totals.get(1)).toBe(8)
    expect(totals.get(2)).toBe(4)
  })

  it('ข้ามบรรทัดที่ยังไม่เลือกสินค้า หรือจำนวนว่าง/ไม่ใช่ตัวเลขบวก', () => {
    const totals = sumQuantityByProduct([
      { productId: '', quantity: '3' },
      { productId: '1', quantity: '' },
      { productId: '1', quantity: 'abc' },
      { productId: '1', quantity: '-2' },
    ])
    expect(totals.size).toBe(0)
  })
})

function lowStockItem(productId: number, total: number, reorderPoint: number): LowStockItem {
  return {
    product_id: productId,
    product_sku: `P${productId}`,
    product_name: `สินค้า ${productId}`,
    unit: 'ชิ้น',
    reorder_point: reorderPoint,
    total_quantity: total,
  }
}

describe('toLowStockLookup', () => {
  it('ค้นหาสินค้าที่ต่ำกว่าจุดสั่งซื้อได้ด้วย product id', () => {
    const lookup = toLowStockLookup([lowStockItem(3, 25, 30), lowStockItem(10, 0, 100)])
    expect(lookup.get(3)?.total_quantity).toBe(25)
    expect(lookup.has(10)).toBe(true)
    expect(lookup.has(1)).toBe(false)
  })
})

describe('getShortage', () => {
  it('คำนวณจำนวนที่ขาดจากยอดรวมทุกคลัง', () => {
    expect(getShortage(lowStockItem(1, 25, 30))).toBe(5)
    expect(getShortage(lowStockItem(1, 0, 100))).toBe(100)
  })

  it('ไม่คืนค่าติดลบเมื่อยอดรวมไม่ต่ำกว่าจุดสั่งซื้อ', () => {
    expect(getShortage(lowStockItem(1, 30, 30))).toBe(0)
    expect(getShortage(lowStockItem(1, 50, 30))).toBe(0)
  })
})
