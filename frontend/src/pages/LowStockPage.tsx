
import { useQuery } from '@tanstack/react-query'

import { listLowStock } from '../api/endpoints'
import { useUser } from '../contexts/UserContext'
import QueryState from '../components/QueryState'
import { queryKeys } from '../lib/queryKeys'

function LowStockPage() {
  const { currentUser } = useUser()

  const lowStockQuery = useQuery({
    queryKey: queryKeys.lowStock.list(currentUser?.id ?? null),
    queryFn: listLowStock,
    enabled: currentUser !== null,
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

      <QueryState
        isLoading={lowStockQuery.isPending}
        error={lowStockQuery.error}
        isEmpty={lowStockQuery.data?.data.length === 0}
        emptyMessage="ไม่มีสินค้าที่ต่ำกว่าจุดสั่งซื้อ"
        onRetry={() => lowStockQuery.refetch()}
      >
        {lowStockQuery.data && (
          <table>
            <thead>
              <tr>
                <th>รหัสสินค้า</th>
                <th>ชื่อสินค้า</th>
                <th>หน่วย</th>
                <th>จุดสั่งซื้อ</th>
                <th>จำนวนคงเหลือรวม</th>
                <th>จำนวนที่ขาด</th>
              </tr>
            </thead>

            <tbody>
              {lowStockQuery.data.data.map((item) => (
                <tr key={item.product_id}>
                  <td>{item.product_sku}</td>
                  <td>{item.product_name}</td>
                  <td>{item.unit}</td>
                  <td>{item.reorder_point}</td>
                  <td>{item.total_quantity}</td>
                  <td>
                    {Math.max(0, item.reorder_point - item.total_quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </QueryState>
    </section>
  )
}

export default LowStockPage
