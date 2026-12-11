import { useQuery } from '@tanstack/react-query'

import { listStockBalances } from '../api/endpoints'
import { getErrorMessage } from '../api/errors'
import { useUser } from '../contexts/UserContext'
import { queryKeys } from '../lib/queryKeys'
import { getAvailableQuantity } from '../lib/stock'

interface AvailableStockProps {
  // id ของข้อความ ใช้ผูกกับช่องจำนวนผ่าน aria-describedby
  id: string
  productId: number
  warehouseId: number
  label: string
  unit: string
  // จำนวนรวมที่กำลังจะเบิก/โอนของสินค้านี้ ถ้าไม่ส่งมา (เช่นปรับยอด) จะไม่ตรวจว่าเกินยอด
  requestedTotal?: number
}

// แสดงยอดคงเหลือปัจจุบันของสินค้า 1 ตัวในคลัง 1 คลัง ระหว่างกรอกฟอร์ม
function AvailableStock({
  id,
  productId,
  warehouseId,
  label,
  unit,
  requestedTotal,
}: AvailableStockProps) {
  const { currentUser } = useUser()

  // ระบุทั้งสินค้าและคลัง จึงได้กลับมาไม่เกิน 1 แถว
  const params = {
    product_id: productId,
    warehouse_id: warehouseId,
    page: 1,
    page_size: 1,
  }

  // ใช้ key ใต้ 'stock-balances' เพื่อให้การ invalidate เดิม (หลังทำรายการ/reversal/ยอดไม่พอ)
  // ดึงยอดของส่วนนี้ใหม่ด้วยอัตโนมัติ
  const balanceQuery = useQuery({
    queryKey: queryKeys.stockBalances.list(currentUser?.id ?? null, params),
    queryFn: () => listStockBalances(params),
    enabled: currentUser !== null,
  })

  if (balanceQuery.isPending) {
    return (
      <p id={id} className="stock-hint" aria-live="polite">
        กำลังโหลดยอดคงเหลือ...
      </p>
    )
  }

  if (balanceQuery.isError) {
    return (
      <p id={id} className="stock-hint stock-hint--error" aria-live="polite">
        โหลดยอดคงเหลือไม่สำเร็จ: {getErrorMessage(balanceQuery.error)}
      </p>
    )
  }

  const available = getAvailableQuantity(
    balanceQuery.data.data,
    productId,
    warehouseId,
  )
  const shortage =
    requestedTotal === undefined ? 0 : requestedTotal - available

  return (
    <p id={id} className="stock-hint" aria-live="polite">
      {label}: <strong>{available.toLocaleString('th-TH')}</strong> {unit}
      {shortage > 0 && (
        <span className="stock-hint__warning">
          {' '}
          — จำนวนที่กรอกเกินยอดคงเหลือ (ขาด {shortage.toLocaleString('th-TH')}{' '}
          {unit})
        </span>
      )}
    </p>
  )
}

export default AvailableStock
