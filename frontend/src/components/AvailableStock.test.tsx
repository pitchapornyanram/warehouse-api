import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { listStockBalances } from '../api/endpoints'
import { ApiError } from '../api/errors'
import type { Paged, StockBalance } from '../api/types'
import AvailableStock from './AvailableStock'

// แทนการเรียก API จริงด้วยฟังก์ชันปลอม เพื่อกำหนดผลลัพธ์เองในแต่ละ test
vi.mock('../api/endpoints', () => ({
  listStockBalances: vi.fn(),
}))

// แทน context ผู้ใช้ ให้เหมือนเลือกผู้ใช้ id 1 ไว้แล้ว
vi.mock('../contexts/UserContext', () => ({
  useUser: () => ({
    currentUser: { id: 1, name: 'Staff 1', email: 'staff1@example.com', role: 'staff' },
  }),
}))

const mockedListStockBalances = vi.mocked(listStockBalances)

function pagedOf(rows: StockBalance[]): Paged<StockBalance> {
  return { data: rows, page: 1, page_size: 1, total: rows.length }
}

const row: StockBalance = {
  product_id: 1,
  product_sku: 'P001',
  product_name: 'สินค้า A',
  unit: 'ชิ้น',
  warehouse_id: 1,
  warehouse_code: 'WH-A',
  warehouse_name: 'คลังหลัก',
  quantity: 40,
  reorder_point: 10,
}

// สร้าง QueryClient ใหม่ทุก test (ไม่ให้ cache ข้าม test) และปิด retry ให้ error แสดงทันที
function renderWithClient(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

const baseProps = {
  id: 'stock-1',
  productId: 1,
  warehouseId: 1,
  label: 'คงเหลือในคลังต้นทาง',
  unit: 'ชิ้น',
}

describe('AvailableStock', () => {
  beforeEach(() => {
    mockedListStockBalances.mockReset()
  })

  it('เรียก API ด้วยสินค้าและคลังที่เลือก แล้วแสดงยอดคงเหลือ', async () => {
    mockedListStockBalances.mockResolvedValue(pagedOf([row]))

    renderWithClient(<AvailableStock {...baseProps} requestedTotal={10} />)

    expect(screen.getByText('กำลังโหลดยอดคงเหลือ...')).toBeInTheDocument()
    expect(await screen.findByText('40')).toBeInTheDocument()
    expect(screen.queryByText(/เกินยอดคงเหลือ/)).not.toBeInTheDocument()
    expect(mockedListStockBalances).toHaveBeenCalledWith(
      expect.objectContaining({ product_id: 1, warehouse_id: 1 }),
    )
  })

  it('แสดง 0 เมื่อสินค้ายังไม่เคยเข้าคลังนี้ (ไม่มีแถว)', async () => {
    mockedListStockBalances.mockResolvedValue(pagedOf([]))

    renderWithClient(<AvailableStock {...baseProps} />)

    expect(await screen.findByText('0')).toBeInTheDocument()
  })

  it('เตือนพร้อมบอกจำนวนที่ขาดเมื่อกรอกเกินยอดคงเหลือ', async () => {
    mockedListStockBalances.mockResolvedValue(pagedOf([row]))

    renderWithClient(<AvailableStock {...baseProps} requestedTotal={45} />)

    expect(await screen.findByText(/จำนวนที่กรอกเกินยอดคงเหลือ \(ขาด 5 ชิ้น\)/)).toBeInTheDocument()
  })

  it('ไม่ตรวจว่าเกินยอดเมื่อไม่ได้ส่ง requestedTotal (เช่นปรับยอด)', async () => {
    mockedListStockBalances.mockResolvedValue(pagedOf([row]))

    renderWithClient(<AvailableStock {...baseProps} label="ยอดในระบบ" />)

    expect(await screen.findByText('40')).toBeInTheDocument()
    expect(screen.getByText(/ยอดในระบบ/)).toBeInTheDocument()
    expect(screen.queryByText(/เกินยอดคงเหลือ/)).not.toBeInTheDocument()
  })

  it('แสดงข้อความ error ที่แปลแล้วเมื่อโหลดยอดไม่สำเร็จ', async () => {
    mockedListStockBalances.mockRejectedValue(new ApiError(403, 'FORBIDDEN', ''))

    renderWithClient(<AvailableStock {...baseProps} />)

    expect(
      await screen.findByText('โหลดยอดคงเหลือไม่สำเร็จ: คุณไม่มีสิทธิ์ทำรายการนี้'),
    ).toBeInTheDocument()
  })
})
