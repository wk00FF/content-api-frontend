import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useAuthStore } from './auth'
import type { User } from '@/types'

// Мокаем localStorage для node-окружения
const localStorageMock = (() => {
  let store: Record<string, string> = {}
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => {
      store[key] = value
    },
    removeItem: (key: string) => {
      delete store[key]
    },
    clear: () => {
      store = {}
    },
  }
})()

Object.defineProperty(globalThis, 'localStorage', {
  value: localStorageMock,
  writable: true,
})

// Мокаем api/auth, чтобы управлять getMe()
vi.mock('@/api/auth', () => ({
  getMe: vi.fn(),
}))

// Мокаем tokens, чтобы localStorage работал в node-окружении
vi.mock('@/lib/tokens', () => ({
  getAccessToken: vi.fn(() => localStorage.getItem('access_token')),
  getRefreshToken: vi.fn(() => localStorage.getItem('refresh_token')),
  setTokens: vi.fn(({ access, refresh }: { access: string; refresh: string }) => {
    localStorage.setItem('access_token', access)
    localStorage.setItem('refresh_token', refresh)
  }),
  clearTokens: vi.fn(() => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
  }),
}))

import { getMe } from '@/api/auth'

const mockedGetMe = getMe as ReturnType<typeof vi.fn>

const makeUser = (id: number, email: string): User => ({
  id,
  email,
  name: `User ${id}`,
  is_active: true,
  is_superuser: false,
  created_at: '',
})

// Хелпер для сброса стора и localStorage между тестами
function resetStore() {
  const state = useAuthStore.getState()
  state.logout()
  localStorage.clear()
}

beforeEach(() => {
  resetStore()
  mockedGetMe.mockReset()
})

afterEach(() => {
  resetStore()
  vi.restoreAllMocks()
})

describe('auth store race condition', () => {
  it('устаревший результат init() не перезаписывает состояние после setAuth()', async () => {
    const oldUser = makeUser(1, 'old@example.com')
    const newUser = makeUser(2, 'new@example.com')

    // getMe() задерживаем намеренно
    let resolveGetMe!: (user: User) => void
    const getMePromise = new Promise<User>((resolve) => {
      resolveGetMe = resolve
    })
    mockedGetMe.mockImplementation(() => getMePromise)

    // Запускаем init() — getMe() ещё не завершён
    const initPromise = useAuthStore.getState().init()

    // Пока getMe() висит, вызываем setAuth() с новыми данными
    useAuthStore.getState().setAuth(newUser, {
      access: 'access-new',
      refresh: 'refresh-new',
    })

    expect(useAuthStore.getState().user).toEqual(newUser)
    expect(useAuthStore.getState().isAuthenticated).toBe(true)

    // Теперь завершаем старый getMe() — он НЕ должен перезаписать newUser
    resolveGetMe(oldUser)
    await initPromise

    expect(useAuthStore.getState().user).toEqual(newUser)
    expect(useAuthStore.getState().isAuthenticated).toBe(true)
    expect(useAuthStore.getState().token).toBe('access-new')
  })

  it('устаревший результат init() не перезаписывает состояние после logout()', async () => {
    const oldUser = makeUser(1, 'old@example.com')

    let resolveGetMe!: (user: User) => void
    const getMePromise = new Promise<User>((resolve) => {
      resolveGetMe = resolve
    })
    mockedGetMe.mockImplementation(() => getMePromise)

    // Запускаем init() — getMe() ещё не завершён
    const initPromise = useAuthStore.getState().init()

    // Пока getMe() висит, выходим из системы
    useAuthStore.getState().logout()

    expect(useAuthStore.getState().user).toBeNull()
    expect(useAuthStore.getState().isAuthenticated).toBe(false)

    // Завершаем старый getMe() — он НЕ должен восстановить oldUser
    resolveGetMe(oldUser)
    await initPromise

    expect(useAuthStore.getState().user).toBeNull()
    expect(useAuthStore.getState().isAuthenticated).toBe(false)
    expect(useAuthStore.getState().token).toBeNull()
  })

  it('init() с ошибкой getMe() не перезаписывает состояние после setAuth()', async () => {
    const newUser = makeUser(2, 'new@example.com')

    mockedGetMe.mockRejectedValue(new Error('Unauthorized'))

    // Запускаем init() — getMe() упадёт с ошибкой
    const initPromise = useAuthStore.getState().init()

    // Пока getMe() висит, вызываем setAuth()
    useAuthStore.getState().setAuth(newUser, {
      access: 'access-new',
      refresh: 'refresh-new',
    })

    expect(useAuthStore.getState().user).toEqual(newUser)

    await initPromise

    // Ошибка старого init() не должна сбросить состояние
    expect(useAuthStore.getState().user).toEqual(newUser)
    expect(useAuthStore.getState().isAuthenticated).toBe(true)
  })

  it('init() без токенов не перезаписывает состояние после setAuth()', async () => {
    const newUser = makeUser(2, 'new@example.com')

    // Нет токенов в localStorage — init() должен сразу завершиться
    localStorage.clear()

    // Сначала устанавливаем авторизацию
    useAuthStore.getState().setAuth(newUser, {
      access: 'access-new',
      refresh: 'refresh-new',
    })

    expect(useAuthStore.getState().user).toEqual(newUser)

    // Теперь вызываем init() — токены уже есть (setAuth их положил),
    // но getMe() задерживаем
    let resolveGetMe!: (user: User) => void
    const getMePromise = new Promise<User>((resolve) => {
      resolveGetMe = resolve
    })
    mockedGetMe.mockImplementation(() => getMePromise)

    const oldUser = makeUser(1, 'old@example.com')
    const initPromise = useAuthStore.getState().init()

    // Пока getMe() висит, выходим
    useAuthStore.getState().logout()

    resolveGetMe(oldUser)
    await initPromise

    expect(useAuthStore.getState().user).toBeNull()
    expect(useAuthStore.getState().isAuthenticated).toBe(false)
  })

  it('init() успешно завершается, если нет промежуточных вызовов', async () => {
    const user = makeUser(1, 'test@example.com')
    mockedGetMe.mockResolvedValue(user)

    localStorage.setItem('access_token', 'access-token')
    localStorage.setItem('refresh_token', 'refresh-token')

    await useAuthStore.getState().init()

    expect(useAuthStore.getState().user).toEqual(user)
    expect(useAuthStore.getState().isAuthenticated).toBe(true)
    expect(useAuthStore.getState().isInitialized).toBe(true)
    expect(useAuthStore.getState().token).toBe('access-token')
  })
})
