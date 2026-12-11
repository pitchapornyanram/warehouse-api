
import { useState, type FormEvent } from 'react'

import {
  productSchema,
  editProductSchema,
  type ProductFormValues,
} from '../schemas/productSchema'
import { toFieldErrors } from '../lib/formErrors'

type ProductFormState = ProductFormValues & {
  is_active: boolean
}

interface ProductFormProps {
  mode: 'create' | 'edit'
  initialValues?: Partial<ProductFormState>
  isSubmitting: boolean
  serverError?: string
  serverFieldErrors?: Record<string, string>
  onSubmit: (
  values: ProductFormValues & { is_active?: boolean }
) => void
  onCancel: () => void
}

function ProductForm({
  mode,
  initialValues,
  isSubmitting,
  serverError,
  serverFieldErrors = {},
  onSubmit,
  onCancel,
}: ProductFormProps) {
  const [values, setValues] = useState<ProductFormState>({
    sku: initialValues?.sku ?? '',
    name: initialValues?.name ?? '',
    unit: initialValues?.unit ?? '',
    reorder_point: initialValues?.reorder_point ?? 0,
    is_active: initialValues?.is_active ?? true,
  })

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [reorderPointInput, setReorderPointInput] = useState(
  String(initialValues?.reorder_point ?? 0),
)
  function updateField<K extends keyof ProductFormState>(
    field: K,
    value: ProductFormState[K],
  ) {
    setValues((previous) => ({ ...previous, [field]: value }))

    setFieldErrors((previous) => ({
      ...previous,
      [field]: '',
    }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()

  const formValues = {
    ...values,
    reorder_point:
      reorderPointInput === '' ? 0 : Number(reorderPointInput),
  }

  const result =
    mode === 'edit'
      ? editProductSchema.safeParse(formValues)
      : productSchema.safeParse(formValues)

  if (!result.success) {
    setFieldErrors(toFieldErrors(result.error))
    return
  }

  setFieldErrors({})
  onSubmit(result.data)
}

  function getFieldError(field: string) {
  return field in fieldErrors
    ? fieldErrors[field]
    : serverFieldErrors[field]
    }

  return (
    <form className="product-form" onSubmit={handleSubmit} noValidate>
      <div>
        <label htmlFor="product-sku">SKU</label>
        <input
          id="product-sku"
          name="sku"
          value={values.sku}
          onChange={(event) => updateField('sku', event.target.value)}
          disabled={isSubmitting}
          aria-invalid={Boolean(getFieldError('sku'))}
          aria-describedby={getFieldError('sku') ? 'product-sku-error' : undefined}
        />
        {getFieldError('sku') && (
          <p id="product-sku-error" role="alert">
            {getFieldError('sku')}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="product-name">ชื่อสินค้า</label>
        <input
          id="product-name"
          name="name"
          value={values.name}
          onChange={(event) => updateField('name', event.target.value)}
          disabled={isSubmitting}
          aria-invalid={Boolean(getFieldError('name'))}
          aria-describedby={getFieldError('name') ? 'product-name-error' : undefined}
        />
        {getFieldError('name') && (
          <p id="product-name-error" role="alert">
            {getFieldError('name')}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="product-unit">หน่วยนับ</label>
        <input
          id="product-unit"
          name="unit"
          value={values.unit}
          onChange={(event) => updateField('unit', event.target.value)}
          disabled={isSubmitting}
          aria-invalid={Boolean(getFieldError('unit'))}
          aria-describedby={getFieldError('unit') ? 'product-unit-error' : undefined}
        />
        {getFieldError('unit') && (
          <p id="product-unit-error" role="alert">
            {getFieldError('unit')}
          </p>
        )}
      </div>

      <div>
  <label htmlFor="product-reorder-point">จุดสั่งซื้อ</label>
  <input
    id="product-reorder-point"
    name="reorder_point"
    type="number"
    min="0"
    step="1"
    value={reorderPointInput}
    onChange={(event) => {
      setReorderPointInput(event.target.value)

      setFieldErrors((previous) => ({
        ...previous,
        reorder_point: '',
      }))
    }}
    disabled={isSubmitting}
    aria-invalid={Boolean(getFieldError('reorder_point'))}
    aria-describedby={
      getFieldError('reorder_point')
        ? 'product-reorder-point-error'
        : undefined
    }
  />
  {getFieldError('reorder_point') && (
    <p id="product-reorder-point-error" role="alert">
      {getFieldError('reorder_point')}
    </p>
  )}
</div>

      {mode === 'edit' && (
        <div>
          <label>
            <input
              type="checkbox"
              checked={values.is_active}
              onChange={(event) =>
                updateField('is_active', event.target.checked)
              }
              disabled={isSubmitting}
            />
            เปิดใช้งานสินค้า
          </label>
        </div>
      )}

      {serverError && <p role="alert">{serverError}</p>}

      <div>
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting
            ? 'กำลังบันทึก...'
            : mode === 'create'
              ? 'เพิ่มสินค้า'
              : 'บันทึกการแก้ไข'}
        </button>

        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          ยกเลิก
        </button>
      </div>
    </form>
  )
}

export default ProductForm
