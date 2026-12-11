
import { useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'

import { listUsers, getProfile } from '../api/endpoints'
import { setCurrentUserId } from '../api/client'
import { getErrorMessage } from '../api/errors'
import {
  readSelectedUserId,
  writeSelectedUserId,
} from '../lib/selectedUserStorage'

import { UserContext, type UserContextValue } from './userContextObject'

interface UserProviderProps {
  children: ReactNode
}

export function UserProvider({ children }: UserProviderProps) {
  const queryClient = useQueryClient()

  // เก็บแค่ id ของผู้ใช้ที่เลือก เริ่มจากค่าที่จำไว้ใน localStorage
  // และตั้ง X-User-ID ทันที เพื่อให้ request แรกหลัง refresh ส่ง header ถูกต้อง
  const [selectedUserId, setSelectedUserId] = useState<number | null>(() => {
    const storedId = readSelectedUserId()
    setCurrentUserId(storedId)
    return storedId
  })

  // โหลดรายชื่อผู้ใช้
  const usersQuery = useQuery({
    queryKey: ['users'],
    queryFn: listUsers,
  })

  const users = usersQuery.data?.data ?? []

  // หาผู้ใช้จาก id ทุกครั้งที่ render (ไม่เก็บ object ซ้ำใน state)
  // ถ้า id ที่จำไว้ไม่มีในรายชื่อแล้ว (เช่น seed ข้อมูลใหม่) จะได้ null และต้องเลือกใหม่
  const currentUser = users.find((user) => user.id === selectedUserId) ?? null

  // โหลด Profile ของผู้ใช้ที่เลือก
  const profileQuery = useQuery({
    queryKey: ['profile', currentUser?.id],
    queryFn: getProfile,
    enabled: currentUser !== null,
  })

  // เปลี่ยนผู้ใช้งานปัจจุบัน
  function selectUser(id: number | null) {
    const user = users.find((item) => item.id === id) ?? null

    // ล้าง Cache ของข้อมูลเดิม ยกเว้นรายชื่อผู้ใช้
    queryClient.removeQueries({
      predicate: (query) => query.queryKey[0] !== 'users',
    })

    // เปลี่ยน X-User-ID, จำไว้สำหรับ refresh ครั้งถัดไป และเปลี่ยนผู้ใช้ใน Context
    setCurrentUserId(user?.id ?? null)
    writeSelectedUserId(user?.id ?? null)
    setSelectedUserId(user?.id ?? null)
  }

  const value: UserContextValue = {
    users,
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
