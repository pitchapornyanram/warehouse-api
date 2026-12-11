import { createContext } from 'react'

import type { UserOption, UserProfile } from '../api/types'

export interface UserContextValue {
  users: UserOption[]
  currentUser: UserOption | null
  profile: UserProfile | null
  usersLoading: boolean
  profileLoading: boolean
  error: string
  selectUser: (id: number | null) => void
}

// แยก context object ไว้ไฟล์นี้ เพื่อให้ไฟล์ .tsx export เฉพาะ component
// (Vite Fast Refresh ทำงานถูกต้องเมื่อไฟล์ component export แต่ component)
export const UserContext = createContext<UserContextValue | null>(null)
