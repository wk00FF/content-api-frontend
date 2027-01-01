import { create } from 'zustand'
import type { User } from '@/types'
import { getAccessToken, getRefreshToken, setTokens, clearTokens } from '@/lib/tokens'
import { getMe } from '@/api/auth'
import { getAuthGeneration, incrementAuthGeneration } from '@/lib/authGeneration'
import { queryClient } from '@/lib/queryClient'

type AuthState = {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  isInitialized: boolean
  setAuth: (user: User, tokens: { access: string; refresh: string }) => void
  setUser: (user: User) => void
  logout: () => void
  init: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isInitialized: false,
  setAuth: (user: User, tokens: { access: string; refresh: string }) => {
    incrementAuthGeneration()
    setTokens(tokens)
    void queryClient.cancelQueries()
    queryClient.getQueryCache().clear()
    queryClient.getMutationCache().clear()
    set({ user, token: tokens.access, isAuthenticated: true, isInitialized: true })
  },
  setUser: (user: User) => {
    set({ user })
  },
  logout: () => {
    incrementAuthGeneration()
    clearTokens()
    void queryClient.cancelQueries()
    queryClient.getQueryCache().clear()
    queryClient.getMutationCache().clear()
    set({ user: null, token: null, isAuthenticated: false, isInitialized: true })
  },
  init: async () => {
    const generation = getAuthGeneration() + 1
    incrementAuthGeneration()
    const access = getAccessToken()
    const refresh = getRefreshToken()

    if (!access || !refresh) {
      if (generation === getAuthGeneration()) {
        set({ user: null, token: null, isAuthenticated: false, isInitialized: true })
      }
      return
    }

    try {
      const user = await getMe()
      if (generation !== getAuthGeneration()) return
      set({ user, token: access, isAuthenticated: true, isInitialized: true })
    } catch {
      if (generation !== getAuthGeneration()) return
      // Если запрос профиля завершился ошибкой после обработки интерцептором — токены очищаются, пользователь выходит из системы
      clearTokens()
      set({ user: null, token: null, isAuthenticated: false, isInitialized: true })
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
