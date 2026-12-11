import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'

import {
  listLowStock,
  listProducts,
  listStockBalances,
  listWarehouses,
} from '../api/endpoints'
import type { StockBalance } from '../api/types'
import BalancesPage from './BalancesPage'

vi.mock('../api/endpoints', () => ({
  listLowStock: vi.fn(),
  listProducts: vi.fn(),
  listStockBalances: vi.fn(),
  listWarehouses: vi.fn(),
}))

vi.mock('../contexts/UserContext', () => ({
  useUser: () => ({
    currentUser: { id: 1, name: 'Staff 1', email: 'staff1@example.com', role: 'staff' },
  }),
}))

function balance(productId: number, sku: string, warehouseId: number, quantity: number, reorderPoint: number): StockBalance {
  return {
    product_id: productId,
    product_sku: sku,
    product_name: `สินค้า ${sku}`,
    unit: 'ชิ้น',
    warehouse_id: warehouseId,
    warehouse_code: `WH-${warehouseId}`,
    warehouse_name: `คลัง ${warehouseId}`,
    quantity,
    reorder_point: reorderPoint,
  }
}

// หน้านี้อ่าน/เขียนตัวกรองใน URL จึงต้องมี Router ห่อ
function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/balances']}>
        <BalancesPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('BalancesPage', () => {
  beforeEach(() => {
    vi.mocked(listProducts).mockResolvedValue({ data: [], page: 1, page_size: 100, total: 0 })
    vi.mocked(listWarehouses).mockResolvedValue({ data: [], page: 1, page_size: 100, total: 0 })
    vi.mocked(listStockBalances).mockResolvedValue({
      data: [
        // P003: คลัง 1 มี 20 แต่ยอดรวมทุกคลัง 25 < 30 → ต้องไฮไลต์ทั้งที่แถวนี้มี 20
        balance(3, 'P003', 1, 20, 30),
        // P001: คลัง 1 มีแค่ 5 < 10 แต่ยอดรวมไม่ต่ำ (ไม่อยู่ใน low-stock) → ปกติ
        balance(1, 'P001', 1, 5, 10),
      ],
      page: 1,
      page_size: 20,
      total: 2,
    })
    vi.mocked(listLowStock).mockResolvedValue({
      data: [
        {
          product_id: 3,
          product_sku: 'P003',
          product_name: 'สินค้า P003',
          unit: 'ชิ้น',
          reorder_point: 30,
          total_quantity: 25,
        },
      ],
    })
  })

  it('ไฮไลต์แถวตามยอดรวมทุกคลังจาก low-stock ไม่ใช่ยอดในแถว', async () => {
    renderPage()

    const lowRow = (await screen.findByText('P003')).closest('tr')
    const normalRow = screen.getByText('P001').closest('tr')
    if (!lowRow || !normalRow) throw new Error('ไม่พบแถวในตาราง')

    expect(lowRow).toHaveClass('balance-row--low')
    expect(
      await within(lowRow).findByText(/ยอดรวมทุกคลังต่ำกว่าจุดสั่งซื้อ \(รวม 25 \/ 30\)/),
    ).toBeInTheDocument()

    expect(normalRow).not.toHaveClass('balance-row--low')
    expect(within(normalRow).getByText('ปกติ')).toBeInTheDocument()
  })

  it('แจ้งเตือนเมื่อตรวจสอบสินค้าต่ำกว่าจุดสั่งซื้อไม่สำเร็จ แต่ยังแสดงยอดคงเหลือได้', async () => {
    vi.mocked(listLowStock).mockRejectedValue(new Error('network'))

    renderPage()

    expect(await screen.findByText(/ตรวจสอบสินค้าต่ำกว่าจุดสั่งซื้อไม่สำเร็จ/)).toBeInTheDocument()
    expect(screen.getByText('P003')).toBeInTheDocument()
  })
})
