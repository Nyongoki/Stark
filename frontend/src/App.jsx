import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import AppLayout from './components/AppLayout.jsx'
import LoadingScreen from './components/LoadingScreen.jsx'
import NotFoundRoute from './components/NotFoundRoute.jsx'
import ProtectedRoute, {
  PublicOnlyRoute,
} from './components/RouteGuards.jsx'
import { AuthProvider } from './context/AuthProvider.jsx'
import AccountsPage from './pages/AccountsPage.jsx'
import CategoriesPage from './pages/CategoriesPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import BudgetsPage from './pages/BudgetsPage.jsx'
import ExternalDebtsPage from './pages/ExternalDebtsPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import TransactionsPage from './pages/TransactionsPage.jsx'
import TransfersPage from './pages/TransfersPage.jsx'
import { useAuth } from './context/useAuth.js'

function AppRoutes() {
  const { status } = useAuth()

  if (status === 'loading') {
    return <LoadingScreen label="Checking your session..." />
  }

  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="accounts" element={<AccountsPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="transactions" element={<TransactionsPage />} />
          <Route path="transfers" element={<TransfersPage />} />
          <Route path="budgets" element={<BudgetsPage />} />
          <Route path="debts" element={<ExternalDebtsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundRoute />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}