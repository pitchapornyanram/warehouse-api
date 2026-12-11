
import { useQuery } from '@tanstack/react-query'

import {
  listProducts,
  listStockBalances,
  listWarehouses,
} from '../api/endpoints'
import { useUser } from '../contexts/UserContext'
import Pagination from '../components/Pagination'
import QueryState from '../components/QueryState'
import { queryKeys } from '../lib/queryKeys'
import { useQueryParams } from '../hooks/useQueryParams'

const PAGE_SIZE = 20
const OPTION_PAGE_SIZE = 100

function BalancesPage() {
  const { currentUser } = useUser()

  const {
    getOptionalPositiveInt,
    setParams,
    setPage,
  } = useQueryParams()

  const productId = getOptionalPositiveInt('product_id')
  const warehouseId = getOptionalPositiveInt('warehouse_id')
  const page = getOptionalPositiveInt('page') ?? 1

  const params = {
    page,
    page_size: PAGE_SIZE,
    product_id: productId,
    warehouse_id: warehouseId,
  }

  // ดึงยอดคงเหลือ
  const balancesQuery = useQuery({
    queryKey: queryKeys.stockBalances.list(
      currentUser?.id ?? null,
      params,
    ),
    queryFn: () => listStockBalances(params),
    enabled: currentUser !== null,
  })

  // ดึงรายการสินค้าเพื่อใช้ในตัวกรอง
  const productsQuery = useQuery({
    queryKey: queryKeys.products.list(currentUser?.id ?? null, {
      page: 1,
      page_size: OPTION_PAGE_SIZE,
    }),
    queryFn: () =>
      listProducts({
        page: 1,
        page_size: OPTION_PAGE_SIZE,
      }),
    enabled: currentUser !== null,
  })

  // ดึงรายการคลังเพื่อใช้ในตัวกรอง
  const warehousesQuery = useQuery({
    queryKey: queryKeys.warehouses.list(currentUser?.id ?? null, {
      page: 1,
      page_size: OPTION_PAGE_SIZE,
    }),
    queryFn: () =>
      listWarehouses({
        page: 1,
        page_size: OPTION_PAGE_SIZE,
      }),
    enabled: currentUser !== null,
  })

  return (
    <section className="products-page balances-page">
      <div className="products-page__header">
        <h2>ยอดคงเหลือสินค้า</h2>
      </div>

      <div className="products-page__search">
        <div>
          <label htmlFor="balance-product">สินค้า</label>
          <select
            id="balance-product"
            value={productId?.toString() ?? ''}
            onChange={(event) =>
              setParams({
                product_id: event.target.value
                  ? Number(event.target.value)
                  : undefined,
              })
            }
            disabled={productsQuery.isPending}
          >
            <option value="">สินค้าทั้งหมด</option>
            {productsQuery.data?.data.map((product) => (
              <option key={product.id} value={product.id}>
                {product.sku} - {product.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="balance-warehouse">คลังสินค้า</label>
          <select
            id="balance-warehouse"
            value={warehouseId?.toString() ?? ''}
            onChange={(event) =>
              setParams({
                warehouse_id: event.target.value
                  ? Number(event.target.value)
                  : undefined,
              })
            }
            disabled={warehousesQuery.isPending}
          >
            <option value="">ทุกคลังสินค้า</option>
            {warehousesQuery.data?.data.map((warehouse) => (
              <option key={warehouse.id} value={warehouse.id}>
                {warehouse.code} - {warehouse.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <QueryState
        isLoading={balancesQuery.isPending}
        error={balancesQuery.error}
        isEmpty={balancesQuery.data?.total === 0}
        emptyMessage="ไม่พบข้อมูลยอดคงเหลือ"
        onRetry={() => balancesQuery.refetch()}
      >
        {balancesQuery.data && (
          <>
            <table>
              <thead>
                <tr>
                  <th>รหัสสินค้า</th>
                  <th>ชื่อสินค้า</th>
                  <th>หน่วย</th>
                  <th>รหัสคลัง</th>
                  <th>ชื่อคลัง</th>
                  <th>จำนวนคงเหลือ</th>
                  <th>จุดสั่งซื้อ</th>
                </tr>
              </thead>

              <tbody>
                {balancesQuery.data.data.map((balance) => (
                  <tr
                    key={`${balance.product_id}-${balance.warehouse_id}`}
                  >
                    <td>{balance.product_sku}</td>
                    <td>{balance.product_name}</td>
                    <td>{balance.unit}</td>
                    <td>{balance.warehouse_code}</td>
                    <td>{balance.warehouse_name}</td>
                    <td>{balance.quantity}</td>
                    <td>{balance.reorder_point}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <Pagination
              page={balancesQuery.data.page}
              pageSize={balancesQuery.data.page_size}
              total={balancesQuery.data.total}
              onPageChange={setPage}
            />
          </>
        )}
      </QueryState>
    </section>
  )
}

export default BalancesPage
