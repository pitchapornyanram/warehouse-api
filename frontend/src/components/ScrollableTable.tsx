import type { ReactNode } from 'react'

interface ScrollableTableProps {
  // ชื่อของตาราง ให้ screen reader รู้ว่าพื้นที่เลื่อนได้นี้คืออะไร
  label: string
  children: ReactNode
}

// ห่อตารางให้เลื่อนแนวนอนได้เมื่อกว้างกว่าจอ (ไม่ดันหน้าทั้งหน้าให้กว้างตาม)
// บนจอเล็กมีข้อความบอกว่าเลื่อนได้ และ tabIndex=0 ให้ใช้ปุ่มลูกศรเลื่อนด้วย keyboard ได้
function ScrollableTable({ label, children }: ScrollableTableProps) {
  return (
    <>
      <p className="table-scroll-hint" aria-hidden="true">
        ← เลื่อนซ้าย-ขวาเพื่อดูข้อมูลทั้งหมด →
      </p>
      <div className="table-scroll" role="region" aria-label={label} tabIndex={0}>
        {children}
      </div>
    </>
  )
}

export default ScrollableTable
