import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'

import { listProducts } from '../api/endpoints'
import type { Role } from '../api/types'
import ProductsPage from './ProductsPage'

vi.mock('../api/endpoints', () => ({
  listProducts: vi.fn(),
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
}))

// เปลี่ยน role ได้ในแต่ละ test
let currentRole: Role = 'admin'
vi.mock('../contexts/useUser', () => ({
  useUser: () => ({
    currentUser: { id: 1, name: 'ผู้ทดสอบ', email: 'test@example.com', role: currentRole },
  }),
}))

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/products']}>
        <ProductsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('ProductsPage', () => {
  beforeEach(() => {
    currentRole = 'admin'
    vi.mocked(listProducts).mockResolvedValue({
      data: [
        { id: 1, sku: 'P001', name: 'สินค้า A', unit: 'ชิ้น', reorder_point: 10, is_active: true },
        { id: 2, sku: 'P002', name: 'สินค้า B', unit: 'กล่อง', reorder_point: 20, is_active: true },
      ],
      page: 1,
      page_size: 20,
      total: 2,
    })
  })

  it('กดแก้ไขสินค้าตัวที่สองขณะฟอร์มของตัวแรกเปิดอยู่: ฟอร์มแสดงค่าของตัวที่สอง', async () => {
    const user = userEvent.setup()
    renderPage()

    const editButtons = await screen.findAllByRole('button', { name: 'แก้ไข' })
    await user.click(editButtons[0])
    expect(screen.getByLabelText('SKU')).toHaveValue('P001')

    await user.click(editButtons[1])
    expect(screen.getByLabelText('SKU')).toHaveValue('P002')
    expect(screen.getByLabelText('หน่วยนับ')).toHaveValue('กล่อง')
  })

  it('เปิดฟอร์มแล้ว focus อยู่ที่ช่องแรก', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'เพิ่มสินค้า' }))

    expect(screen.getByLabelText('SKU')).toHaveFocus()
  })

  it('staff ไม่เห็นปุ่มเพิ่มและแก้ไขสินค้า', async () => {
    currentRole = 'staff'
    renderPage()

    expect(await screen.findByText('P001')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'เพิ่มสินค้า' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'แก้ไข' })).not.toBeInTheDocument()
  })
})
