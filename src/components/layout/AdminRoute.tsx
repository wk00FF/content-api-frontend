import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'

export function AdminRoute() {
  const { isAuthenticated, user } = useAuth()
  if (!isAuthenticated || !user?.is_superuser) {
    return <Navigate to="/" replace />
  }
  return <Outlet />
}