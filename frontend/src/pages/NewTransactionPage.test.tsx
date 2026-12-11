import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import {
  issueStock,
  listProducts,
  listStockBalances,
  listWarehouses,
  receiveStock,
} from '../api/endpoints'
import NewTransactionPage from './NewTransactionPage'

vi.mock('../api/endpoints', () => ({
  adjustStock: vi.fn(),
  issueStock: vi.fn(),
  listProducts: vi.fn(),
  listStockBalances: vi.fn(),
  listWarehouses: vi.fn(),
  receiveStock: vi.fn(),
  transferStock: vi.fn(),
}))

vi.mock('../contexts/UserContext', () => ({
  useUser: () => ({
    currentUser: { id: 1, name: 'Staff 1', email: 'staff1@example.com', role: 'staff' },
  }),
}))

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <NewTransactionPage />
    </QueryClientProvider>,
  )
}

describe('NewTransactionPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(listProducts).mockResolvedValue({
      data: [
        { id: 1, sku: 'P001', name: 'สินค้า A', unit: 'ชิ้น', reorder_point: 10, is_active: true },
        { id: 2, sku: 'P002', name: 'สินค้า B', unit: 'ชิ้น', reorder_point: 20, is_active: true },
      ],
      page: 1,
      page_size: 100,
      total: 2,
    })
    vi.mocked(listWarehouses).mockResolvedValue({
      data: [{ id: 1, code: 'WH-A', name: 'คลังหลัก', is_active: true }],
      page: 1,
      page_size: 100,
      total: 1,
    })
    vi.mocked(listStockBalances).mockResolvedValue({ data: [], page: 1, page_size: 1, total: 0 })
  })

  it('กดบันทึกตอนยังไม่เลือกข้อมูล: แสดง error ที่ช่อง และไม่เรียก API', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'บันทึกรับสินค้า' }))

    expect(screen.getByLabelText('คลังสินค้า')).toHaveAccessibleDescription('กรุณาเลือกคลังสินค้า')
    expect(screen.getByLabelText('สินค้ารายการที่ 1')).toHaveAccessibleDescription('กรุณาเลือกสินค้า')
    expect(receiveStock).not.toHaveBeenCalled()
  })

  it('เลือกสินค้าซ้ำ: แสดง error ที่บรรทัดที่ซ้ำ และไม่เรียก API', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.selectOptions(await screen.findByLabelText('ประเภทการทำรายการ'), 'issue')
    await user.selectOptions(screen.getByLabelText('คลังสินค้า'), '1')
    await user.selectOptions(screen.getByLabelText('สินค้ารายการที่ 1'), '1')
    await user.click(screen.getByRole('button', { name: '+ เพิ่มสินค้า' }))
    await user.selectOptions(screen.getByLabelText('สินค้ารายการที่ 2'), '1')
    await user.click(screen.getByRole('button', { name: 'บันทึกเบิกสินค้า' }))

    expect(screen.getByLabelText('สินค้ารายการที่ 2')).toHaveAccessibleDescription(
      'สินค้านี้ถูกเลือกในบรรทัดอื่นแล้ว',
    )
    expect(screen.getByLabelText('สินค้ารายการที่ 1')).not.toHaveAttribute('aria-invalid', 'true')
    expect(issueStock).not.toHaveBeenCalled()
  })

  it('ข้อมูลถูกต้อง: ส่ง request ตาม API spec', async () => {
    const user = userEvent.setup()
    vi.mocked(receiveStock).mockResolvedValue({
      id: 9,
      doc_no: 'GR-0009',
      type: 'receive',
      created_by: 1,
      created_at: '2026-12-11T10:00:00+07:00',
      reverses_id: null,
      movements: [],
    })
    renderPage()

    await user.selectOptions(await screen.findByLabelText('คลังสินค้า'), '1')
    await user.selectOptions(screen.getByLabelText('สินค้ารายการที่ 1'), '2')
    await user.clear(screen.getByLabelText('จำนวน'))
    await user.type(screen.getByLabelText('จำนวน'), '15')
    await user.click(screen.getByRole('button', { name: 'บันทึกรับสินค้า' }))

    expect(receiveStock).toHaveBeenCalledWith({
      warehouse_id: 1,
      lines: [{ product_id: 2, quantity: 15 }],
    })
    expect(await screen.findByText(/GR-0009/)).toBeInTheDocument()
  })
})
