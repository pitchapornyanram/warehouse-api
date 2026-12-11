import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { listLowStock, listStockBalances } from '../api/endpoints'
import type { StockBalance } from '../api/types'
import LowStockPage from './LowStockPage'

vi.mock('../api/endpoints', () => ({
  listLowStock: vi.fn(),
  listStockBalances: vi.fn(),
}))

vi.mock('../contexts/UserContext', () => ({
  useUser: () => ({
    currentUser: { id: 1, name: 'Staff 1', email: 'staff1@example.com', role: 'staff' },
  }),
}))

const mockedListLowStock = vi.mocked(listLowStock)
const mockedListStockBalances = vi.mocked(listStockBalances)

function balance(warehouseId: number, code: string, name: string, quantity: number): StockBalance {
  return {
    product_id: 3,
    product_sku: 'P003',
    product_name: 'สินค้า C',
    unit: 'ชิ้น',
    warehouse_id: warehouseId,
    warehouse_code: code,
    warehouse_name: name,
    quantity,
    reorder_point: 30,
  }
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <LowStockPage />
    </QueryClientProvider>,
  )
}

describe('LowStockPage', () => {
  beforeEach(() => {
    mockedListLowStock.mockReset()
    mockedListStockBalances.mockReset()
  })

  it('แสดงสินค้า แยกยอดตามคลัง พร้อมยอดรวม จุดสั่งซื้อ และจำนวนที่ขาด', async () => {
    mockedListLowStock.mockResolvedValue({
      data: [
        {
          product_id: 3,
          product_sku: 'P003',
          product_name: 'สินค้า C',
          unit: 'ชิ้น',
          reorder_point: 30,
          total_quantity: 25,
        },
      ],
    })
    mockedListStockBalances.mockResolvedValue({
      data: [balance(1, 'WH-A', 'คลังหลัก', 5), balance(2, 'WH-B', 'คลังสาขา', 20)],
      page: 1,
      page_size: 100,
      total: 2,
    })

    renderPage()

    const rowA = (await screen.findByText('WH-A - คลังหลัก')).closest('tr')
    const rowB = screen.getByText('WH-B - คลังสาขา').closest('tr')
    if (!rowA || !rowB) throw new Error('ไม่พบแถวของคลัง')

    const cellTexts = (row: HTMLElement) =>
      within(row).getAllByRole('cell').map((cell) => cell.textContent)

    // แถวแรกของสินค้ามีข้อมูลระดับสินค้าครบ (ใช้ rowSpan):
    // รหัส ชื่อ หน่วย | คลัง ยอดในคลัง | ยอดรวม จุดสั่งซื้อ จำนวนที่ขาด (30 - 25 = 5)
    expect(cellTexts(rowA)).toEqual([
      'P003', 'สินค้า C', 'ชิ้น', 'WH-A - คลังหลัก', '5', '25', '30', '5',
    ])
    // แถวที่สองมีแค่คลังกับยอดในคลัง (ช่องอื่นถูก rowSpan ของแถวแรกครอบไว้)
    expect(cellTexts(rowB)).toEqual(['WH-B - คลังสาขา', '20'])

    expect(mockedListStockBalances).toHaveBeenCalledWith(
      expect.objectContaining({ product_id: 3 }),
    )
    expect(screen.getByText(/คำนวณจากยอดรวมทุกคลัง/)).toBeInTheDocument()
  })

  it('สินค้าที่ยังไม่เคยเข้าคลังใดแสดงข้อความแทนรายชื่อคลัง', async () => {
    mockedListLowStock.mockResolvedValue({
      data: [
        {
          product_id: 10,
          product_sku: 'P010',
          product_name: 'สินค้า J',
          unit: 'ชิ้น',
          reorder_point: 100,
          total_quantity: 0,
        },
      ],
    })
    mockedListStockBalances.mockResolvedValue({ data: [], page: 1, page_size: 100, total: 0 })

    renderPage()

    expect(await screen.findByText('ยังไม่มีสินค้าในคลังใด')).toBeInTheDocument()
  })

  it('แสดงข้อความเมื่อไม่มีสินค้าต่ำกว่าจุดสั่งซื้อ', async () => {
    mockedListLowStock.mockResolvedValue({ data: [] })

    renderPage()

    expect(await screen.findByText('ไม่มีสินค้าที่ต่ำกว่าจุดสั่งซื้อ')).toBeInTheDocument()
    expect(mockedListStockBalances).not.toHaveBeenCalled()
  })
})
