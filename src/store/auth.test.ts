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

    // Есть токены, иначе init() выйдет сразу, не вызвав getMe()
    localStorage.setItem('access_token', 'access-old')
    localStorage.setItem('refresh_token', 'refresh-old')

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

    // Есть токены, иначе init() выйдет сразу, не вызвав getMe()
    localStorage.setItem('access_token', 'access-old')
    localStorage.setItem('refresh_token', 'refresh-old')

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

    // Есть токены, иначе init() выйдет сразу, не вызвав getMe()
    localStorage.setItem('access_token', 'access-old')
    localStorage.setItem('refresh_token', 'refresh-old')

    // getMe() задерживаем управляемым Promise, который потом отклоняется
    let rejectGetMe!: (err: Error) => void
    const getMePromise = new Promise<User>((_resolve, reject) => {
      rejectGetMe = reject
    })
    mockedGetMe.mockImplementation(() => getMePromise)

    // Запускаем init() — getMe() ещё не завершён
    const initPromise = useAuthStore.getState().init()

    // Пока getMe() висит, вызываем setAuth()
    useAuthStore.getState().setAuth(newUser, {
      access: 'access-new',
      refresh: 'refresh-new',
    })

    expect(useAuthStore.getState().user).toEqual(newUser)

    // Отклоняем старый getMe() — ошибка не должна сбросить состояние
    rejectGetMe(new Error('Unauthorized'))
    await initPromise

    expect(useAuthStore.getState().user).toEqual(newUser)
    expect(useAuthStore.getState().isAuthenticated).toBe(true)
  })

  it('logout() во время выполняющегося init() не отменяется устаревшим getMe()', async () => {
    const oldUser = makeUser(1, 'old@example.com')
    const newUser = makeUser(2, 'new@example.com')

    // Есть токены, иначе init() выйдет сразу, не вызвав getMe()
    localStorage.setItem('access_token', 'access-old')
    localStorage.setItem('refresh_token', 'refresh-old')

    let resolveGetMe!: (user: User) => void
    const getMePromise = new Promise<User>((resolve) => {
      resolveGetMe = resolve
    })
    mockedGetMe.mockImplementation(() => getMePromise)

    // Сначала устанавливаем авторизацию
    useAuthStore.getState().setAuth(newUser, {
      access: 'access-new',
      refresh: 'refresh-new',
    })

    expect(useAuthStore.getState().user).toEqual(newUser)

    // Теперь вызываем init() — getMe() задерживаем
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

  it('временная сетевая ошибка не удаляет токены', async () => {
    localStorage.setItem('access_token', 'access-token')
    localStorage.setItem('refresh_token', 'refresh-token')
    mockedGetMe.mockRejectedValue(new Error('Network Error'))

    await useAuthStore.getState().init()

    expect(localStorage.getItem('access_token')).toBe('access-token')
    expect(localStorage.getItem('refresh_token')).toBe('refresh-token')
    expect(useAuthStore.getState().isAuthenticated).toBe(false)
    expect(useAuthStore.getState().isInitialized).toBe(true)
  })

  it('HTTP 500 не удаляет токены', async () => {
    localStorage.setItem('access_token', 'access-token')
    localStorage.setItem('refresh_token', 'refresh-token')
    const err = new Error('Server Error') as Error & { response: { status: number } }
    err.response = { status: 500 }
    mockedGetMe.mockRejectedValue(err)

    await useAuthStore.getState().init()

    expect(localStorage.getItem('access_token')).toBe('access-token')
    expect(localStorage.getItem('refresh_token')).toBe('refresh-token')
    expect(useAuthStore.getState().isAuthenticated).toBe(false)
  })

  it('окончательная ошибка авторизации приводит к logout', async () => {
    localStorage.setItem('access_token', 'access-token')
    localStorage.setItem('refresh_token', 'refresh-token')
    const err = new Error('Unauthorized') as Error & { response: { status: number } }
    err.response = { status: 401 }
    mockedGetMe.mockRejectedValue(err)

    await useAuthStore.getState().init()

    expect(localStorage.getItem('access_token')).toBeNull()
    expect(localStorage.getItem('refresh_token')).toBeNull()
    expect(useAuthStore.getState().isAuthenticated).toBe(false)
  })

  it('устаревший init не меняет новую сессию при ошибке', async () => {
    const newUser = makeUser(2, 'new@example.com')
    localStorage.setItem('access_token', 'access-old')
    localStorage.setItem('refresh_token', 'refresh-old')

    let rejectGetMe!: (err: Error) => void
    const getMePromise = new Promise<User>((_resolve, reject) => {
      rejectGetMe = reject
    })
    mockedGetMe.mockImplementation(() => getMePromise)

    const initPromise = useAuthStore.getState().init()

    useAuthStore.getState().setAuth(newUser, { access: 'access-new', refresh: 'refresh-new' })

    const err = new Error('Unauthorized') as Error & { response: { status: number } }
    err.response = { status: 401 }
    rejectGetMe(err)
    await initPromise

    expect(useAuthStore.getState().user).toEqual(newUser)
    expect(useAuthStore.getState().isAuthenticated).toBe(true)
    expect(localStorage.getItem('access_token')).toBe('access-new')
  })
})
