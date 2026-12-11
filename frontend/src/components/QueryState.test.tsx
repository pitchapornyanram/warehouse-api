import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from '../api/errors'
import QueryState from './QueryState'

// ทดสอบ 4 สถานะที่ทุกหน้าที่ดึงข้อมูลต้องมี: โหลด, error, ว่าง, มีข้อมูล
describe('QueryState', () => {
  it('แสดงสถานะกำลังโหลด และยังไม่แสดงข้อมูล', () => {
    render(
      <QueryState isLoading>
        <p>ตารางข้อมูล</p>
      </QueryState>,
    )

    expect(screen.getByRole('status')).toHaveTextContent('กำลังโหลดข้อมูล...')
    expect(screen.queryByText('ตารางข้อมูล')).not.toBeInTheDocument()
  })

  it('แสดงข้อความ error ที่แปลแล้ว และกดปุ่มลองใหม่ได้', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(
      <QueryState isLoading={false} error={new ApiError(403, 'FORBIDDEN', '')} onRetry={onRetry}>
        <p>ตารางข้อมูล</p>
      </QueryState>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('คุณไม่มีสิทธิ์ทำรายการนี้')
    expect(screen.queryByText('FORBIDDEN')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'ลองใหม่' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('แสดงข้อความเมื่อไม่มีข้อมูล', () => {
    render(
      <QueryState isLoading={false} isEmpty emptyMessage="ไม่พบสินค้า">
        <p>ตารางข้อมูล</p>
      </QueryState>,
    )

    expect(screen.getByRole('status')).toHaveTextContent('ไม่พบสินค้า')
    expect(screen.queryByText('ตารางข้อมูล')).not.toBeInTheDocument()
  })

  it('แสดงข้อมูลเมื่อโหลดสำเร็จและมีข้อมูล', () => {
    render(
      <QueryState isLoading={false} isEmpty={false}>
        <p>ตารางข้อมูล</p>
      </QueryState>,
    )

    expect(screen.getByText('ตารางข้อมูล')).toBeInTheDocument()
  })
})
