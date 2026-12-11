
import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'

import { listUsers, getProfile } from '../api/endpoints'
import { setCurrentUserId } from '../api/client'
import { getErrorMessage } from '../api/errors'

import type { UserOption, UserProfile } from '../api/types'

interface UserContextValue {
  users: UserOption[]
  currentUser: UserOption | null
  profile: UserProfile | null
  usersLoading: boolean
  profileLoading: boolean
  error: string
  selectUser: (id: number | null) => void
}

const UserContext = createContext<UserContextValue | null>(null)

interface UserProviderProps {
  children: ReactNode
}

export function UserProvider({ children }: UserProviderProps) {
  const queryClient = useQueryClient()

  const [currentUser, setCurrentUser] = useState<UserOption | null>(null)

  // โหลดรายชื่อผู้ใช้
  const usersQuery = useQuery({
    queryKey: ['users'],
    queryFn: listUsers,
  })

  // โหลด Profile ของผู้ใช้ที่เลือก
  const profileQuery = useQuery({
    queryKey: ['profile', currentUser?.id],
    queryFn: getProfile,
    enabled: currentUser !== null,
  })

  // เปลี่ยนผู้ใช้งานปัจจุบัน
  function selectUser(id: number | null) {
    const user =
      usersQuery.data?.data.find((item) => item.id === id) ?? null

    // ล้าง Cache ของข้อมูลเดิม ยกเว้นรายชื่อผู้ใช้
    queryClient.removeQueries({
      predicate: (query) => query.queryKey[0] !== 'users',
    })

    // เปลี่ยน X-User-ID
    setCurrentUserId(user?.id ?? null)

    // เปลี่ยนผู้ใช้งานใน Context
    setCurrentUser(user)
  }

  const value: UserContextValue = {
    users: usersQuery.data?.data ?? [],
    currentUser,
    profile: profileQuery.data ?? null,
    usersLoading: usersQuery.isPending,
    profileLoading: profileQuery.isFetching,
    error: usersQuery.error
      ? getErrorMessage(usersQuery.error)
      : profileQuery.error
        ? getErrorMessage(profileQuery.error)
        : '',
    selectUser,
  }

  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  )
}

// Hook สำหรับให้ Component อื่นเรียกใช้ User Context
export function useUser() {
  const context = useContext(UserContext)

  if (!context) {
    throw new Error('useUser must be used inside UserProvider')
  }

  return context
}
