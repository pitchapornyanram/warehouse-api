
export type Role = 'admin' | 'staff'

export interface Paged<T> {
  data: T[]
  page: number
  page_size: number
  total: number
}

export interface PageParams {
  page?: number
  page_size?: number
}

export interface ErrorBody {
  error: { code: string; message: string }
}

// ---------- Users / Profile ----------
export interface UserProfile {
  id: number
  name: string
  email: string
  role: Role
}

// ใช้กับ GET /users สำหรับเลือกผู้ใช้งาน
export type UserOption = UserProfile

// ---------- Products ----------
export interface Product {
  id: number
  sku: string
  name: string
  unit: string
  reorder_point: number
  is_active: boolean
}

export interface ProductParams extends PageParams {
  q?: string
}

export interface CreateProductRequest {
  sku: string
  name: string
  unit: string
  reorder_point?: number
}

export type UpdateProductRequest =
  Partial<CreateProductRequest & { is_active: boolean }>

// ---------- Warehouses ----------
export interface Warehouse {
  id: number
  code: string
  name: string
  is_active: boolean
}

export interface CreateWarehouseRequest {
  code: string
  name: string
}

export interface UpdateWarehouseRequest {
  code?: string
  name?: string
  is_active?: boolean
}

// ---------- Transactions ----------
export type DocumentType =
  | 'receive'
  | 'issue'
  | 'transfer'
  | 'adjust'
  | 'reversal'

export interface StockMovement {
  product_id: number
  warehouse_id: number
  quantity_change: number
}

export interface StockDocument {
  id: number
  doc_no: string
  type: DocumentType
  created_by: number
  created_at: string
  reverses_id: number | null
  movements: StockMovement[]
}

export interface QuantityLine {
  product_id: number
  quantity: number
}

export interface ReceiveRequest {
  warehouse_id: number
  lines: QuantityLine[]
}

export type IssueRequest = ReceiveRequest

export interface TransferRequest {
  from_warehouse_id: number
  to_warehouse_id: number
  lines: QuantityLine[]
}

export interface AdjustRequest {
  warehouse_id: number
  lines: {
    product_id: number
    actual_quantity: number
  }[]
}

// adjust อาจตอบ 200 พร้อม message เมื่อยอดไม่เปลี่ยน
export interface NoChangeResult {
  message: string
}

export type AdjustResult = StockDocument | NoChangeResult

export function isStockDocument(
  result: AdjustResult
): result is StockDocument {
  return 'id' in result
}

// ---------- Stock balances ----------
export interface StockBalance {
  product_id: number
  product_sku: string
  product_name: string
  unit: string
  warehouse_id: number
  warehouse_code: string
  warehouse_name: string
  quantity: number
  reorder_point: number
}

export interface StockBalanceParams extends PageParams {
  product_id?: number
  warehouse_id?: number
}

// ---------- Movements ----------
export interface MovementRecord {
  movement_id: number
  document_id: number
  doc_no: string
  document_type: DocumentType
  product_id: number
  product_sku: string
  product_name: string
  warehouse_id: number
  warehouse_code: string
  warehouse_name: string
  quantity_change: number
  created_at: string
  is_reversed: boolean
}

export interface MovementParams extends PageParams {
  from?: string
  to?: string
  warehouse_id?: number
  product_id?: number
}

// ---------- Low stock ----------
export interface LowStockItem {
  product_id: number
  product_sku: string
  product_name: string
  unit: string
  reorder_point: number
  total_quantity: number
}
