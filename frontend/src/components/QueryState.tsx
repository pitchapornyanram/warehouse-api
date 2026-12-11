import type { ReactNode } from 'react'
import { getErrorMessage } from '../api/errors'

interface QueryStateProps {
  isLoading: boolean
  error?: unknown // ส่ง query.error ตรงๆ ได้เลย
  isEmpty?: boolean
  emptyMessage?: string
  onRetry?: () => void
  children: ReactNode
}

function QueryState({
  isLoading,
  error,
  isEmpty = false,
  emptyMessage = 'ไม่พบข้อมูล',
  onRetry,
  children,
}: QueryStateProps) {
  if (isLoading) {
    return <p role="status">กำลังโหลดข้อมูล...</p>
  }

  if (error) {
    return (
      <div role="alert">
        <p>{getErrorMessage(error)}</p>
        {onRetry && (
          <button type="button" onClick={onRetry}>
            ลองใหม่
          </button>
        )}
      </div>
    )
  }

  if (isEmpty) {
    return <p role="status">{emptyMessage}</p>
  }

  return <>{children}</>
}

export default QueryState