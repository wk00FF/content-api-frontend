import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/store/auth'

export function AdminRoute() {
  const { isAuthenticated, user, isInitialized } = useAuthStore()

  if (!isInitialized) {
    return null
  }

  if (!isAuthenticated || !user?.is_superuser) {
    return <Navigate to="/" replace />
  }
  return <Outlet />
}