import { useContext } from 'react'

import { UserContext } from './userContextObject'

// Hook สำหรับให้ Component อื่นเรียกใช้ User Context
export function useUser() {
  const context = useContext(UserContext)

  if (!context) {
    throw new Error('useUser must be used inside UserProvider')
  }

  return context
}
