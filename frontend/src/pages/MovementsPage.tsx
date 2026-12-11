
import { useQuery } from '@tanstack/react-query'

import {
  listMovements,
  listProducts,
  listWarehouses,
} from '../api/endpoints'
import type { MovementParams } from '../api/types'
import { useUser } from '../contexts/UserContext'
import Pagination from '../components/Pagination'
import QueryState from '../components/QueryState'
import { queryKeys } from '../lib/queryKeys'
import { useQueryParams } from '../hooks/useQueryParams'

const PAGE_SIZE = 20
const OPTION_PAGE_SIZE = 100

function MovementsPage() {
  const { currentUser } = useUser()

  const {
    getString,
    getOptionalPositiveInt,
    setParams,
    setPage,
  } = useQueryParams()

  // อ่านค่าตัวกรองจาก URL
  const from = getString('from')
  const to = getString('to')
  const productId = getOptionalPositiveInt('product_id')
  const warehouseId = getOptionalPositiveInt('warehouse_id')
  const page = getOptionalPositiveInt('page') ?? 1

  // เตรียม parameters สำหรับเรียก API
  const params: MovementParams = {
    page,
    page_size: PAGE_SIZE,
    from: from || undefined,
    to: to || undefined,
    product_id: productId,
    warehouse_id: warehouseId,
  }

  // ดึงประวัติการเคลื่อนไหว
  const movementsQuery = useQuery({
    queryKey: queryKeys.movements.list(
      currentUser?.id ?? null,
      params,
    ),
    queryFn: () => listMovements(params),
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

  // ดึงรายการคลังสินค้าเพื่อใช้ในตัวกรอง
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
    <section className="products-page movements-page">
      <div className="products-page__header">
        <h2>ประวัติการเคลื่อนไหว</h2>
      </div>

      <div className="products-page__search">
        <div>
          <label htmlFor="movement-from">ตั้งแต่วันที่</label>
          <input
            id="movement-from"
            type="date"
            value={from}
            max={to || undefined}
            onChange={(event) =>
              setParams({ from: event.target.value || undefined })
            }
          />
        </div>

        <div>
          <label htmlFor="movement-to">ถึงวันที่</label>
          <input
            id="movement-to"
            type="date"
            value={to}
            min={from || undefined}
            onChange={(event) =>
              setParams({ to: event.target.value || undefined })
            }
          />
        </div>

        <div>
          <label htmlFor="movement-product">สินค้า</label>
          <select
            id="movement-product"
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
          <label htmlFor="movement-warehouse">คลังสินค้า</label>
          <select
            id="movement-warehouse"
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
        isLoading={movementsQuery.isPending}
        error={movementsQuery.error}
        isEmpty={movementsQuery.data?.total === 0}
        emptyMessage="ไม่พบประวัติการเคลื่อนไหว"
        onRetry={() => movementsQuery.refetch()}
      >
        {movementsQuery.data && (
          <>
            <table>
              <thead>
                <tr>
                  <th>วันที่</th>
                  <th>เลขที่เอกสาร</th>
                  <th>ประเภท</th>
                  <th>รหัสสินค้า</th>
                  <th>ชื่อสินค้า</th>
                  <th>คลังสินค้า</th>
                  <th>จำนวนที่เปลี่ยนแปลง</th>
                  <th>สถานะ</th>
                </tr>
              </thead>

              <tbody>
                {movementsQuery.data.data.map((movement) => (
                  <tr key={movement.movement_id}>
                    <td>
                      {new Date(movement.created_at).toLocaleString('th-TH')}
                    </td>
                    <td>{movement.doc_no}</td>
                    <td>{movement.document_type}</td>
                    <td>{movement.product_sku}</td>
                    <td>{movement.product_name}</td>
                    <td>
                      {movement.warehouse_code} - {movement.warehouse_name}
                    </td>
                    <td>
                      {movement.quantity_change > 0 ? '+' : ''}
                      {movement.quantity_change}
                    </td>
                    <td>
                      {movement.is_reversed ? 'ถูกกลับรายการแล้ว' : 'ปกติ'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <Pagination
              page={movementsQuery.data.page}
              pageSize={movementsQuery.data.page_size}
              total={movementsQuery.data.total}
              onPageChange={setPage}
            />
          </>
        )}
      </QueryState>
    </section>
  )
}

export default MovementsPage
