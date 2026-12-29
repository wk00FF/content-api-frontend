import { create } from 'zustand'
import type { User } from '@/types'
import { getAccessToken, getRefreshToken, setTokens, clearTokens } from '@/lib/tokens'
import { getMe } from '@/api/auth'

type AuthState = {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  setAuth: (user: User, tokens: { access: string; refresh: string }) => void
  setUser: (user: User) => void
  logout: () => void
  init: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  setAuth: (user: User, tokens: { access: string; refresh: string }) => {
    setTokens(tokens)
    set({ user, token: tokens.access, isAuthenticated: true })
  },
   setUser: (user: User) => {
     set({ user })
   },
  logout: () => {
    clearTokens()
    set({ user: null, token: null, isAuthenticated: false })
  },
  init: async () => {
    const access = getAccessToken()
    const refresh = getRefreshToken()

    if (!access || !refresh) {
      set({ user: null, token: null, isAuthenticated: false })
      return
    }

    try {
      const user = await getMe()
      set({ user, token: access, isAuthenticated: true })
    } catch {
      // Если сессия не валидна — пробуем refresh через интерцептор (getMe использует authClient без интерцептора)
      // При 401 — просто logout
      clearTokens()
      set({ user: null, token: null, isAuthenticated: false })
    }
  },
}))

// Подписка на событие выхода из системы
if (typeof window !== 'undefined') {
  window.addEventListener('auth:logout', () => {
    const store = useAuthStore.getState()
    store.logout()
  })
}
