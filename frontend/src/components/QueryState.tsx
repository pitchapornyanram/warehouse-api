
import type { ReactNode } from 'react'

interface QueryStateProps {
  isLoading: boolean
  error?: string | null
  isEmpty?: boolean
  emptyMessage?: string
  children: ReactNode
}

function QueryState({
  isLoading,
  error,
  isEmpty = false,
  emptyMessage = 'ไม่พบข้อมูล',
  children,
}: QueryStateProps) {
  if (isLoading) {
    return <p role="status">กำลังโหลดข้อมูล...</p>
  }

  if (error) {
    return <p role="alert">{error}</p>
  }

  if (isEmpty) {
    return <p role="status">{emptyMessage}</p>
  }

  return <>{children}</>
}

export default QueryState
