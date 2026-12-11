import { useId } from 'react'
import type { ChangeEvent } from 'react'
import { useUser } from '../contexts/useUser'
import { roleLabel } from '../lib/labels'

function UserSelector() {
  const { users, currentUser, usersLoading, error, selectUser } = useUser()
  const selectId = useId()

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const value = event.target.value
    selectUser(value ? Number(value) : null)
  }

  return (
    <div className="user-selector">
      <label htmlFor={selectId}>ผู้ใช้งาน</label>
      <select
        id={selectId}
        value={currentUser?.id ?? ''}
        onChange={handleChange}
        disabled={usersLoading || users.length === 0}
      >
        <option value="">-- เลือกผู้ใช้งาน --</option>
        {users.map((user) => (
          <option key={user.id} value={user.id}>
            {user.name} ({roleLabel(user.role)})
          </option>
        ))}
      </select>

      {usersLoading && <span role="status">กำลังโหลด...</span>}
      {error && <span role="alert">{error}</span>}
    </div>
  )
}

export default UserSelector