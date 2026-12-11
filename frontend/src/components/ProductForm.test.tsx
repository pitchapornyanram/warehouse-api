import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ProductForm from './ProductForm'

// render ฟอร์มโหมดเพิ่มสินค้า โดยให้ override props เฉพาะที่ test นั้นสนใจ
function renderCreateForm(props: Partial<Parameters<typeof ProductForm>[0]> = {}) {
  const onSubmit = vi.fn()
  render(
    <ProductForm mode="create" isSubmitting={false} onSubmit={onSubmit} onCancel={vi.fn()} {...props} />,
  )
  return { onSubmit }
}

describe('ProductForm', () => {
  it('validate ฝั่ง client: กรอกไม่ครบจะแสดง error ที่ช่อง และไม่ส่งข้อมูล', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderCreateForm()

    await user.click(screen.getByRole('button', { name: 'เพิ่มสินค้า' }))

    expect(screen.getByLabelText('SKU')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('กรุณากรอก SKU')).toBeInTheDocument()
    expect(screen.getByText('กรุณากรอกชื่อสินค้า')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('กรอกครบแล้วส่งค่าที่ผ่าน validation (ตัดช่องว่าง และแปลงจุดสั่งซื้อเป็นตัวเลข)', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderCreateForm()

    await user.type(screen.getByLabelText('SKU'), '  P100 ')
    await user.type(screen.getByLabelText('ชื่อสินค้า'), 'สินค้าใหม่')
    await user.type(screen.getByLabelText('หน่วยนับ'), 'ชิ้น')
    await user.clear(screen.getByLabelText('จุดสั่งซื้อ'))
    await user.type(screen.getByLabelText('จุดสั่งซื้อ'), '15')
    await user.click(screen.getByRole('button', { name: 'เพิ่มสินค้า' }))

    expect(onSubmit).toHaveBeenCalledWith({
      sku: 'P100',
      name: 'สินค้าใหม่',
      unit: 'ชิ้น',
      reorder_point: 15,
    })
  })

  it('error จาก backend ที่ผูกกับ SKU (SKU ซ้ำ) แสดงที่ช่อง SKU', () => {
    renderCreateForm({ serverFieldErrors: { sku: 'รหัสสินค้า (SKU) นี้ถูกใช้แล้ว' } })

    const skuInput = screen.getByLabelText('SKU')
    expect(skuInput).toHaveAttribute('aria-invalid', 'true')
    expect(skuInput).toHaveAccessibleDescription('รหัสสินค้า (SKU) นี้ถูกใช้แล้ว')
  })

  it('ระหว่างรอผลจาก backend ปุ่มถูกปิดเพื่อกันการกดซ้ำ', () => {
    renderCreateForm({ isSubmitting: true })

    expect(screen.getByRole('button', { name: 'กำลังบันทึก...' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'ยกเลิก' })).toBeDisabled()
  })
})
