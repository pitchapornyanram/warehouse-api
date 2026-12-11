
import type { ReactNode } from 'react'
import { useQueries, useQuery, type UseQueryResult } from '@tanstack/react-query'

import { listLowStock, listStockBalances } from '../api/endpoints'
import { getErrorMessage } from '../api/errors'
import type { LowStockItem, Paged, StockBalance } from '../api/types'
import { useUser } from '../contexts/useUser'
import QueryState from '../components/QueryState'
import ScrollableTable from '../components/ScrollableTable'
import { queryKeys } from '../lib/queryKeys'
import { getShortage } from '../lib/stock'

// จำนวนคลังสูงสุดที่ดึงมาแสดงต่อสินค้า (เพดาน page_size ของ backend)
const WAREHOUSE_PAGE_SIZE = 100

function LowStockPage() {
  const { currentUser } = useUser()
  const userId = currentUser?.id ?? null

  // 1) สินค้าที่ยอดรวมทุกคลังต่ำกว่าจุดสั่งซื้อ (backend เป็นคนตัดสิน)
  const lowStockQuery = useQuery({
    queryKey: queryKeys.lowStock.list(userId),
    queryFn: listLowStock,
    enabled: currentUser !== null,
  })

  const items = lowStockQuery.data?.data ?? []

  // 2) ยอดแยกตามคลังของสินค้าแต่ละตัวในรายงาน (1 request ต่อสินค้า)
  // ใช้ key ใต้ 'stock-balances' จึงโหลดใหม่เองเมื่อมีการทำรายการ
  const breakdownQueries = useQueries({
    queries: items.map((item) => {
      const params = {
        product_id: item.product_id,
        page: 1,
        page_size: WAREHOUSE_PAGE_SIZE,
      }
      return {
        queryKey: queryKeys.stockBalances.list(userId, params),
        queryFn: () => listStockBalances(params),
        enabled: currentUser !== null,
      }
    }),
  })

  if (!currentUser) {
    return (
      <section className="products-page low-stock-page">
        <h2>สินค้าต่ำกว่าจุดสั่งซื้อ</h2>
        <p role="status">กรุณาเลือกผู้ใช้งานจากเมนูด้านบน</p>
      </section>
    )
  }

  return (
    <section className="products-page low-stock-page">
      <div className="products-page__header">
        <h2>สินค้าต่ำกว่าจุดสั่งซื้อ</h2>
      </div>

      <p className="page-note">
        คำนวณจากยอดรวมทุกคลังเทียบกับจุดสั่งซื้อของสินค้า (ยอดรวม &lt; จุดสั่งซื้อ)
        ยอดแยกตามคลังแสดงไว้เพื่อช่วยเลือกคลังที่จะรับสินค้าเข้า
      </p>

      <QueryState
        isLoading={lowStockQuery.isPending}
        error={lowStockQuery.error}
        isEmpty={items.length === 0}
        emptyMessage="ไม่มีสินค้าที่ต่ำกว่าจุดสั่งซื้อ"
        onRetry={() => lowStockQuery.refetch()}
      >
        <ScrollableTable label="ตารางสินค้าต่ำกว่าจุดสั่งซื้อ">
          <table>
            <thead>
              <tr>
                <th>รหัสสินค้า</th>
                <th>ชื่อสินค้า</th>
                <th>หน่วย</th>
                <th>คลัง</th>
                <th>ยอดในคลัง</th>
                <th>ยอดรวมทุกคลัง</th>
                <th>จุดสั่งซื้อ</th>
                <th>จำนวนที่ขาด</th>
              </tr>
            </thead>

            {items.map((item, index) => (
              <LowStockProductRows
                key={item.product_id}
                item={item}
                breakdown={breakdownQueries[index]}
              />
            ))}
          </table>
        </ScrollableTable>
      </QueryState>
    </section>
  )
}

interface DetailRow {
  key: string
  warehouse: ReactNode
  quantity: ReactNode
}

interface LowStockProductRowsProps {
  item: LowStockItem
  breakdown: UseQueryResult<Paged<StockBalance>>
}

// แถวของสินค้า 1 ตัว: แตกเป็น 1 แถวต่อคลัง ส่วนข้อมูลระดับสินค้า
// (รหัส ชื่อ หน่วย ยอดรวม จุดสั่งซื้อ จำนวนที่ขาด) ใช้ rowSpan ให้กินทุกแถวของสินค้านั้น
function LowStockProductRows({ item, breakdown }: LowStockProductRowsProps) {
  let detailRows: DetailRow[]

  if (breakdown.isPending) {
    detailRows = [{ key: 'loading', warehouse: 'กำลังโหลดยอดแยกคลัง...', quantity: '—' }]
  } else if (breakdown.isError) {
    detailRows = [
      {
        key: 'error',
        warehouse: `โหลดยอดแยกคลังไม่สำเร็จ: ${getErrorMessage(breakdown.error)}`,
        quantity: '—',
      },
    ]
  } else if (breakdown.data.data.length === 0) {
    // ไม่มีแถวใน stock_balances = ยังไม่เคยมีของเข้าคลังใดเลย
    detailRows = [{ key: 'none', warehouse: 'ยังไม่มีสินค้าในคลังใด', quantity: 0 }]
  } else {
    detailRows = breakdown.data.data.map((balance) => ({
      key: String(balance.warehouse_id),
      warehouse: `${balance.warehouse_code} - ${balance.warehouse_name}`,
      quantity: balance.quantity,
    }))
  }

  const rowSpan = detailRows.length

  return (
    <tbody>
      {detailRows.map((row, index) => (
        <tr key={row.key}>
          {index === 0 && (
            <>
              <td rowSpan={rowSpan}>{item.product_sku}</td>
              <td rowSpan={rowSpan}>{item.product_name}</td>
              <td rowSpan={rowSpan}>{item.unit}</td>
            </>
          )}
          <td>{row.warehouse}</td>
          <td>{row.quantity}</td>
          {index === 0 && (
            <>
              <td rowSpan={rowSpan}>{item.total_quantity}</td>
              <td rowSpan={rowSpan}>{item.reorder_point}</td>
              <td rowSpan={rowSpan} className="low-stock-shortage">
                {getShortage(item)}
              </td>
            </>
          )}
        </tr>
      ))}
    </tbody>
  )
}

export default LowStockPage
