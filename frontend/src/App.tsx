import { Navigate, Route, Routes } from 'react-router'

import Layout from './components/Layout'
import BalancesPage from './pages/BalancesPage'
import LowStockPage from './pages/LowStockPage'
import MovementsPage from './pages/MovementsPage'
import NewTransactionPage from './pages/NewTransactionPage'
import NotFoundPage from './pages/NotFoundPage'
import ProductsPage from './pages/ProductsPage'
import './App.css'

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/products" replace />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="balances" element={<BalancesPage />} />
        <Route path="transactions/new" element={<NewTransactionPage />} />
        <Route path="movements" element={<MovementsPage />} />
        <Route path="low-stock" element={<LowStockPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

export default App