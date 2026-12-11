import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { getProfile, listUsers } from '../api/endpoints'
import { UserProvider } from './UserContext'
import { useUser } from './useUser'

vi.mock('../api/endpoints', () => ({
  listUsers: vi.fn(),
  getProfile: vi.fn(),
}))

const USERS = [
  { id: 1, name: 'Admin 1', email: 'admin1@example.com', role: 'admin' as const },
  { id: 3, name: 'Staff 1', email: 'staff1@example.com', role: 'staff' as const },
]

// component ทดสอบ: แสดงผู้ใช้ปัจจุบัน และมีปุ่มเปลี่ยนเป็น Admin 1
function CurrentUserProbe() {
  const { users, currentUser, selectUser } = useUser()
  return (
    <>
      <p>จำนวนผู้ใช้ในรายชื่อ: {users.length}</p>
      <p>ผู้ใช้ปัจจุบัน: {currentUser?.name ?? 'ยังไม่เลือก'}</p>
      <button type="button" onClick={() => selectUser(1)}>
        เลือก Admin 1
      </button>
    </>
  )
}

function renderWithProvider() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <UserProvider>
        <CurrentUserProbe />
      </UserProvider>
    </QueryClientProvider>,
  )
}

describe('UserProvider', () => {
  beforeEach(() => {
    vi.mocked(listUsers).mockResolvedValue({ data: USERS })
    vi.mocked(getProfile).mockResolvedValue(USERS[0])
  })

  afterEach(() => {
    window.localStorage.clear()
  })

  it('refresh แล้วเลือกผู้ใช้ที่จำไว้ให้อัตโนมัติ', async () => {
    window.localStorage.setItem('warehouse.selectedUserId', '3')

    renderWithProvider()

    expect(await screen.findByText('ผู้ใช้ปัจจุบัน: Staff 1')).toBeInTheDocument()
  })

  it('ผู้ใช้ที่จำไว้ไม่มีในรายชื่อแล้ว: ต้องเลือกใหม่', async () => {
    window.localStorage.setItem('warehouse.selectedUserId', '99')

    renderWithProvider()

    // รอให้รายชื่อผู้ใช้โหลดเสร็จก่อน แล้วค่อยเช็กว่าไม่มีผู้ใช้ถูกเลือก
    await screen.findByText('จำนวนผู้ใช้ในรายชื่อ: 2')
    expect(screen.getByText('ผู้ใช้ปัจจุบัน: ยังไม่เลือก')).toBeInTheDocument()
  })

  it('เลือกผู้ใช้แล้วจำไว้สำหรับครั้งถัดไป', async () => {
    const user = userEvent.setup()
    renderWithProvider()

    await screen.findByText('จำนวนผู้ใช้ในรายชื่อ: 2')
    await user.click(screen.getByRole('button', { name: 'เลือก Admin 1' }))

    expect(await screen.findByText('ผู้ใช้ปัจจุบัน: Admin 1')).toBeInTheDocument()
    expect(window.localStorage.getItem('warehouse.selectedUserId')).toBe('1')
  })
})
