import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Login } from './pages/Login'
import { Register } from './pages/Register'
import { Dashboard } from './pages/Dashboard'
import { Products } from './pages/Products'
import { Orders } from './pages/Orders'
import { Shops } from './pages/Shops'
import { Analytics } from './pages/Analytics'
import { SimpleWorkspace } from './pages/SimpleWorkspace'
import { BusinessRegistration } from './pages/BusinessRegistration'
import { PurchaseOrders } from './pages/PurchaseOrders'
import { CustomerService } from './pages/CustomerService'
import { Layout } from './components/Layout'
import { useAuthStore } from './store/authStore'
import { Onboarding } from './components/Onboarding'
import './styles/global.css'

const queryClient = new QueryClient()

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore()
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Onboarding />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          {/* 简化版工作台 - 独立全屏布局 */}
          <Route path="/workspace" element={
            <ProtectedRoute><SimpleWorkspace /></ProtectedRoute>
          } />
          {/* 原高级功能页面 - 带侧边栏布局 */}
          <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/products" element={<Products />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/shops" element={<Shops />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/business-registration" element={<BusinessRegistration />} />
            <Route path="/purchase-orders" element={<PurchaseOrders />} />
            <Route path="/customer-service" element={<CustomerService />} />
          </Route>
          {/* 默认跳转到简化工作台 */}
          <Route path="/" element={<Navigate to="/workspace" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
