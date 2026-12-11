
import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  createProduct,
  listProducts,
  updateProduct,
} from '../api/endpoints'
import type { Product } from '../api/types'
import type { ProductFormValues } from '../schemas/productSchema'
import { useUser } from '../contexts/useUser'
import Pagination from '../components/Pagination'
import ProductForm from '../components/ProductForm'
import QueryState from '../components/QueryState'
import ScrollableTable from '../components/ScrollableTable'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { getErrorField, getErrorMessage } from '../api/errors'
import { queryKeys } from '../lib/queryKeys'
import { useQueryParams } from '../hooks/useQueryParams'
import { canManageProducts } from '../lib/permissions'

const PAGE_SIZE = 20

type ProductSubmitValues = ProductFormValues & {
  is_active?: boolean
}

function ProductsPage() {
  const { currentUser } = useUser()
  const queryClient = useQueryClient()

  const { getString, getPositiveInt, setParams, setPage } =
    useQueryParams()

  const [isCreating, setIsCreating] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [pendingUpdate, setPendingUpdate] =
    useState<ProductSubmitValues | null>(null)
  const [showDeactivateConfirm, setShowDeactivateConfirm] = useState(false)

  // เปิดฟอร์มเพิ่ม/แก้ไขแล้ว เลื่อนจอไปที่ฟอร์มและ focus ช่องแรก
  // (ฟอร์มอยู่บนสุดของหน้า ถ้ากด "แก้ไข" จากแถวล่างๆ ฟอร์มจะอยู่นอกจอ)
  const formPanelRef = useRef<HTMLElement>(null)
  const openFormKey = isCreating ? 'create' : (editingProduct?.id ?? null)

  useEffect(() => {
    if (openFormKey === null) return
    const panel = formPanelRef.current
    panel?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    panel?.querySelector('input')?.focus({ preventScroll: true })
  }, [openFormKey])

  const search = getString('q')
  const page = getPositiveInt('page', 1)

  const params = {
    page,
    page_size: PAGE_SIZE,
    q: search.trim() || undefined,
  }

  const productsQuery = useQuery({
    queryKey: queryKeys.products.list(currentUser?.id ?? null, params),
    queryFn: () => listProducts(params),
    enabled: currentUser !== null,
  })

  // ข้อมูลสินค้า (ชื่อ หน่วย จุดสั่งซื้อ) แสดงอยู่ในหน้ายอดคงเหลือและรายงานด้วย
  // หลังเพิ่ม/แก้สินค้าจึงต้องโหลด 3 ส่วนนี้ใหม่ ไม่ใช่แค่รายการสินค้า
  async function invalidateProductRelated() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.products.root }),
      queryClient.invalidateQueries({ queryKey: queryKeys.stockBalances.root }),
      queryClient.invalidateQueries({ queryKey: queryKeys.lowStock.root }),
    ])
  }

  const createMutation = useMutation({
    mutationFn: (values: ProductSubmitValues) => createProduct(values),
    onSuccess: async () => {
      closeForm()
      await invalidateProductRelated()
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      values,
    }: {
      id: number
      values: ProductSubmitValues
    }) => updateProduct(id, values),
    onSuccess: async () => {
      closeForm()
      await invalidateProductRelated()
    },
  })

  const canManage = canManageProducts(currentUser?.role)
  const isSubmitting = createMutation.isPending || updateMutation.isPending

  const mutationError = createMutation.error ?? updateMutation.error
  const serverErrorField = getErrorField(mutationError)

  const serverFieldErrors: Record<string, string> = serverErrorField
    ? { [serverErrorField]: getErrorMessage(mutationError) }
    : {}

  const serverError = mutationError && !serverErrorField
    ? getErrorMessage(mutationError)
    : undefined

  function resetMutations() {
    createMutation.reset()
    updateMutation.reset()
  }

  function closeForm() {
    setIsCreating(false)
    setEditingProduct(null)
    setPendingUpdate(null)
    setShowDeactivateConfirm(false)
    resetMutations()
  }

  function openCreateForm() {
    resetMutations()
    setEditingProduct(null)
    setIsCreating(true)
  }

  function openEditForm(product: Product) {
    resetMutations()
    setIsCreating(false)
    setEditingProduct(product)
  }

  function handleFormSubmit(values: ProductSubmitValues) {
    if (!editingProduct) {
      createMutation.mutate(values)
      return
    }

    // ถ้าสินค้าเดิมเปิดใช้งานอยู่ แต่กำลังเปลี่ยนเป็นปิดใช้งาน
    // ให้ผู้ใช้ยืนยันก่อนส่งข้อมูลไป Backend
    if (editingProduct.is_active && values.is_active === false) {
      setPendingUpdate(values)
      setShowDeactivateConfirm(true)
      return
    }

    updateMutation.mutate({
      id: editingProduct.id,
      values,
    })
  }

  function confirmDeactivate() {
    if (!editingProduct || !pendingUpdate) return

    updateMutation.mutate({
      id: editingProduct.id,
      values: pendingUpdate,
    })

    setShowDeactivateConfirm(false)
    setPendingUpdate(null)
  }

  return (
    <section className="products-page">
      <div className="products-page__header">
        <h2>สินค้า</h2>

        {canManage && !isCreating && !editingProduct && (
            <button type="button" onClick={openCreateForm}>
            เพิ่มสินค้า
            </button>
        )}
        </div>

      {(isCreating || editingProduct) && (
        <section
  ref={formPanelRef}
  className="product-form-panel"
  aria-label={isCreating ? 'ฟอร์มเพิ่มสินค้า' : 'ฟอร์มแก้ไขสินค้า'}
>
          <h3>{isCreating ? 'เพิ่มสินค้าใหม่' : 'แก้ไขสินค้า'}</h3>

           

    <ProductForm
      // key เปลี่ยนเมื่อเปลี่ยนสินค้าที่แก้ไข: React สร้างฟอร์มใหม่ให้ค่าเริ่มต้นเป็นของสินค้าตัวใหม่
      // (ถ้าไม่มี key ฟอร์มจะค้างค่าของสินค้าตัวก่อนหน้า)
      key={openFormKey ?? 'closed'}
      mode={isCreating ? 'create' : 'edit'}
      initialValues={editingProduct ?? undefined}
      isSubmitting={isSubmitting}
      serverError={serverError}
      serverFieldErrors={serverFieldErrors}
      onSubmit={handleFormSubmit}
      onCancel={closeForm}
    />
        </section>
      )}

      <div className="products-page__search">
        <label htmlFor="product-search">ค้นหาสินค้า</label>
        <input
          id="product-search"
          type="search"
          placeholder="ค้นหาด้วย SKU หรือชื่อสินค้า"
          value={search}
          onChange={(event) =>
            setParams({ q: event.target.value }, { replace: true })
          }
        />
      </div>

      <QueryState
        isLoading={productsQuery.isPending}
        error={productsQuery.error}
        isEmpty={productsQuery.data?.total === 0}
        emptyMessage="ไม่พบสินค้า"
        onRetry={() => productsQuery.refetch()}
      >
        {productsQuery.data && (
          <>
            <ScrollableTable label="ตารางสินค้า">
              <table>
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>ชื่อสินค้า</th>
                    <th>หน่วย</th>
                    <th>จุดสั่งซื้อ</th>
                    <th>สถานะ</th>
                    {canManage && <th>จัดการ</th>}
                  </tr>
                </thead>

                <tbody>
                  {productsQuery.data.data.map((product) => (
                    <tr key={product.id}>
                      <td>{product.sku}</td>
                      <td>{product.name}</td>
                      <td>{product.unit}</td>
                      <td>{product.reorder_point}</td>
                      <td>
                        {product.is_active ? 'ใช้งาน' : 'ปิดใช้งาน'}
                      </td>

                      {canManage && (
                        <td>
                          <button
                            type="button"
                            onClick={() => openEditForm(product)}
                          >
                            แก้ไข
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollableTable>

            <Pagination
              page={productsQuery.data.page}
              pageSize={productsQuery.data.page_size}
              total={productsQuery.data.total}
              onPageChange={setPage}
            />
          </>
        )}
      </QueryState>

      <ConfirmDialog
        open={showDeactivateConfirm}
        title="ยืนยันการปิดใช้งานสินค้า"
        message={`ต้องการปิดใช้งานสินค้า ${editingProduct?.name ?? ''} ใช่หรือไม่?`}
        confirmLabel="ยืนยันปิดใช้งาน"
        isSubmitting={updateMutation.isPending}
        onConfirm={confirmDeactivate}
        onCancel={() => {
          setShowDeactivateConfirm(false)
          setPendingUpdate(null)
        }}
      />
    </section>
  )
}

export default ProductsPage
