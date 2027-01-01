import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/store/auth'
import { Skeleton } from '@/components/ui/skeleton'

export function AdminRoute() {
  const { isAuthenticated, user, isInitialized } = useAuthStore()

  if (!isInitialized) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Skeleton className="h-8 w-8 rounded-full" />
      </div>
    )
  }

  if (!isAuthenticated || !user?.is_superuser) {
    return <Navigate to="/" replace />
  }
  return <Outlet />
}