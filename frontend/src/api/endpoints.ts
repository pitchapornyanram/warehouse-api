
import { request } from './client'

import type {
  AdjustRequest,
  AdjustResult,
  CreateProductRequest,
  CreateWarehouseRequest,
  IssueRequest,
  LowStockItem,
  MovementParams,
  MovementRecord,
  Paged,
  PageParams,
  Product,
  ProductParams,
  ReceiveRequest,
  StockBalance,
  StockBalanceParams,
  StockDocument,
  TransferRequest,
  UpdateProductRequest,
  UpdateWarehouseRequest,
  UserOption,
  UserProfile,
  Warehouse,
} from './types'

// ---------- Users / Profile ----------

// Public: ไม่จำเป็นต้องมี X-User-ID
export const listUsers = () =>
  request<{ data: UserOption[] }>('/users')

// Protected: ต้องมี X-User-ID
export const getProfile = () =>
  request<UserProfile>('/profile')

// ---------- Products ----------

export const listProducts = (params: ProductParams = {}) =>
  request<Paged<Product>>('/products/', {
    query: { ...params },
  })

export const getProduct = (id: number) =>
  request<Product>(`/products/${id}`)

export const createProduct = (data: CreateProductRequest) =>
  request<Product>('/products/', {
    method: 'POST',
    body: data,
  })

export const updateProduct = (
  id: number,
  data: UpdateProductRequest
) =>
  request<Product>(`/products/${id}`, {
    method: 'PUT',
    body: data,
  })

// ---------- Warehouses ----------

export const listWarehouses = (params: PageParams = {}) =>
  request<Paged<Warehouse>>('/warehouses/', {
    query: { ...params },
  })

export const getWarehouse = (id: number) =>
  request<Warehouse>(`/warehouses/${id}`)

export const createWarehouse = (data: CreateWarehouseRequest) =>
  request<Warehouse>('/warehouses/', {
    method: 'POST',
    body: data,
  })

export const updateWarehouse = (
  id: number,
  data: UpdateWarehouseRequest
) =>
  request<Warehouse>(`/warehouses/${id}`, {
    method: 'PUT',
    body: data,
  })

// ---------- Transactions ----------

export const receiveStock = (data: ReceiveRequest) =>
  request<StockDocument>('/transactions/receive', {
    method: 'POST',
    body: data,
  })

export const issueStock = (data: IssueRequest) =>
  request<StockDocument>('/transactions/issue', {
    method: 'POST',
    body: data,
  })

export const transferStock = (data: TransferRequest) =>
  request<StockDocument>('/transactions/transfer', {
    method: 'POST',
    body: data,
  })

export const adjustStock = (data: AdjustRequest) =>
  request<AdjustResult>('/transactions/adjust', {
    method: 'POST',
    body: data,
  })

export const reverseTransaction = (id: number) =>
  request<StockDocument>(`/transactions/${id}/reversal`, {
    method: 'POST',
  })

// ---------- Stock Balances ----------

export const listStockBalances = (
  params: StockBalanceParams = {}
) =>
  request<Paged<StockBalance>>('/stock-balances/', {
    query: { ...params },
  })

// ---------- Movements ----------

export const listMovements = (params: MovementParams = {}) =>
  request<Paged<MovementRecord>>('/movements/', {
    query: { ...params },
  })

// ---------- Low Stock ----------

export const listLowStock = () =>
  request<{ data: LowStockItem[] }>('/low-stock/')
