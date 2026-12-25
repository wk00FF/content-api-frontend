import { useAuthStore } from '@/store/auth'

export function useAuth() {
  const { user, token, isAuthenticated, setAuth, logout, init } = useAuthStore()

  return {
    user,
    token,
    isAuthenticated,
    setAuth,
    logout,
    init,
  }
}
