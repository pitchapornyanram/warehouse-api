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
  if (pageSize <= 0) {
    return null
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  // URL ระบุหน้าเกินจำนวนหน้าที่มี (แก้ URL เอง หรือข้อมูลลดลง)
  if (page > totalPages) {
    return (
      <nav aria-label="การแบ่งหน้า">
        <p role="status">ไม่มีข้อมูลในหน้านี้</p>
        <button type="button" onClick={() => onPageChange(totalPages)}>
          ไปหน้าสุดท้าย
        </button>
      </nav>
    )
  }

  if (totalPages <= 1) {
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