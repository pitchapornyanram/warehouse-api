interface PaginationProps {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
}

function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
}: PaginationProps) {
  const totalPages = Math.ceil(total / pageSize)

  if (pageSize <= 0 || totalPages <= 1) {
    return null
  }

  const startItem = (page - 1) * pageSize + 1
  const endItem = Math.min(page * pageSize, total)

  return (
    <nav aria-label="การแบ่งหน้า">
      <p>
        แสดง {startItem}–{endItem} จากทั้งหมด {total} รายการ
      </p>

      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        ก่อนหน้า
      </button>

      <span aria-live="polite">
        หน้า {page} จาก {totalPages}
      </span>

      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        ถัดไป
      </button>
    </nav>
  )
}

export default Pagination