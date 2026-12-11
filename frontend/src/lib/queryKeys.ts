import type {
  MovementParams,
  PageParams,
  ProductParams,
  StockBalanceParams,
} from '../api/types'

export const queryKeys = {
  users: ['users'] as const,

  products: {
    root: ['products'] as const,
    list: (userId: number | null, params: ProductParams) =>
  ['products', userId, 'list', params] as const,
  },
  warehouses: {
    root: ['warehouses'] as const,
    list: (userId: number | null, params: PageParams) =>
      ['warehouses', userId, 'list', params] as const,
  },
  stockBalances: {
    root: ['stock-balances'] as const,
    list: (userId: number | null, params: StockBalanceParams) =>
      ['stock-balances', userId, 'list', params] as const,
  },
  movements: {
    root: ['movements'] as const,
    list: (userId: number | null, params: MovementParams) =>
      ['movements', userId, 'list', params] as const,
  },
  lowStock: {
    root: ['low-stock'] as const,
    list: (userId: number | null) => ['low-stock', userId] as const,
  },
}