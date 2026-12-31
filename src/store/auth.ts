import { create } from 'zustand'
import type { User } from '@/types'
import { getAccessToken, getRefreshToken, setTokens, clearTokens } from '@/lib/tokens'
import { getMe } from '@/api/auth'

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

// Счётчик поколений: инкрементируется при каждом init/setAuth/logout,
// чтобы устаревший результат getMe() не перезаписывал более новое состояние.
let initGeneration = 0

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isInitialized: false,
  setAuth: (user: User, tokens: { access: string; refresh: string }) => {
    initGeneration++
    setTokens(tokens)
    set({ user, token: tokens.access, isAuthenticated: true, isInitialized: true })
  },
  setUser: (user: User) => {
    set({ user })
  },
  logout: () => {
    initGeneration++
    clearTokens()
    set({ user: null, token: null, isAuthenticated: false, isInitialized: true })
  },
  init: async () => {
    const generation = ++initGeneration
    const access = getAccessToken()
    const refresh = getRefreshToken()

    if (!access || !refresh) {
      if (generation === initGeneration) {
        set({ user: null, token: null, isAuthenticated: false, isInitialized: true })
      }
      return
    }

    try {
      const user = await getMe()
      if (generation !== initGeneration) return
      set({ user, token: access, isAuthenticated: true, isInitialized: true })
    } catch {
      if (generation !== initGeneration) return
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
