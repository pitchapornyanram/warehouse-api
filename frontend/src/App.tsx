
import { useUser } from './contexts/UserContext'
import type { ChangeEvent } from 'react'
import './App.css'

function App() {
  const {
    users,
    currentUser,
    profile,
    usersLoading,
    profileLoading,
    error,
    selectUser,
  } = useUser()

  function handleUserChange(event: ChangeEvent<HTMLSelectElement>) {
    const value = event.target.value

    selectUser(value ? Number(value) : null)
  }

  return (
    <main>
      <h1>Warehouse Management System</h1>
      <p>Multi-Warehouse Inventory Management System</p>

      <section>
        <h2>เลือกผู้ใช้งาน</h2>

        <select
          value={currentUser?.id ?? ''}
          onChange={handleUserChange}
          disabled={usersLoading || users.length === 0}
        >
          <option value="">-- เลือกผู้ใช้งาน --</option>

          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name} ({user.role})
            </option>
          ))}
        </select>

        {usersLoading && <p>กำลังโหลดรายชื่อผู้ใช้...</p>}

        {profileLoading && <p>กำลังโหลดข้อมูลผู้ใช้...</p>}

        {error && <p role="alert">{error}</p>}

        {profile && (
          <div>
            <h2>ข้อมูลผู้ใช้งาน</h2>
            <p>ID: {profile.id}</p>
            <p>ชื่อ: {profile.name}</p>
            <p>Email: {profile.email}</p>
            <p>Role: {profile.role}</p>
          </div>
        )}
      </section>
    </main>
  )
}

export default App
