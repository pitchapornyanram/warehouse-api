import { NavLink, Outlet } from 'react-router'
import { useUser } from '../contexts/useUser'
import UserSelector from './UserSelector'

const NAV_ITEMS = [
  { to: '/products', label: 'สินค้า' },
  { to: '/balances', label: 'ยอดคงเหลือ' },
  { to: '/transactions/new', label: 'ทำรายการ' },
  { to: '/movements', label: 'ประวัติ' },
  { to: '/low-stock', label: 'ต่ำกว่าจุดสั่งซื้อ' },
]

function Layout() {
  const { currentUser, usersLoading } = useUser()

  return (
    <>
      <header className="app-header">
        <h1>ระบบคลังสินค้า</h1>

        <nav className="app-nav" aria-label="เมนูหลัก">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <UserSelector />
      </header>

      <main className="app-main">
        {currentUser ? (
          <Outlet />
        ) : usersLoading ? (
          // ระหว่างโหลดรายชื่อผู้ใช้ (เช่นหลัง refresh) ยังไม่รู้ว่าผู้ใช้ที่จำไว้ใช้ได้ไหม
          <p role="status">กำลังโหลดข้อมูลผู้ใช้...</p>
        ) : (
          <p role="status">กรุณาเลือกผู้ใช้งานจากเมนูด้านบนเพื่อเริ่มใช้งาน</p>
        )}
      </main>
    </>
  )
}

export default Layout