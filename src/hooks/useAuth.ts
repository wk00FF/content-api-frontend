import { useAuthStore } from '@/store/auth'

export function useAuth() {
  const { user, token, isAuthenticated, isInitialized, setAuth, logout, init } = useAuthStore()

  return {
    user,
    token,
    isAuthenticated,
    isInitialized,
    setAuth,
    logout,
    init,
  }
}
