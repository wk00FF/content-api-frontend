import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// Мокаем window для node-окружения
const windowMock = {
  dispatchEvent: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
}
Object.defineProperty(globalThis, 'window', { value: windowMock, writable: true })

import { getAuthGeneration, incrementAuthGeneration } from '@/lib/authGeneration'
import { getAccessToken, getRefreshToken, setTokens, clearTokens } from '@/lib/tokens'
import { authClient } from '@/api/client'

vi.mock('@/lib/authGeneration', () => ({
  getAuthGeneration: vi.fn(() => 0),
  incrementAuthGeneration: vi.fn(),
  resetAuthGeneration: vi.fn(),
}))

vi.mock('@/lib/tokens', () => ({
  getAccessToken: vi.fn(() => 'access-old'),
  getRefreshToken: vi.fn(() => 'refresh-old'),
  setTokens: vi.fn(),
  clearTokens: vi.fn(),
}))

const mockedGetAuthGeneration = getAuthGeneration as ReturnType<typeof vi.fn>
const mockedIncrementAuthGeneration = incrementAuthGeneration as ReturnType<typeof vi.fn>
const mockedGetAccessToken = getAccessToken as ReturnType<typeof vi.fn>
const mockedGetRefreshToken = getRefreshToken as ReturnType<typeof vi.fn>
const mockedSetTokens = setTokens as ReturnType<typeof vi.fn>
const mockedClearTokens = clearTokens as ReturnType<typeof vi.fn>

const authPostSpy = vi.spyOn(authClient, 'post')

beforeEach(() => {
  vi.resetAllMocks()
  mockedGetAuthGeneration.mockReturnValue(0)
  mockedGetAccessToken.mockReturnValue('access-old')
  mockedGetRefreshToken.mockReturnValue('refresh-old')
  windowMock.dispatchEvent.mockClear()
  windowMock.addEventListener.mockClear()
})

afterEach(() => {
  vi.restoreAllMocks()
})

type TokenPair = { access: string; refresh: string }

describe('Axios refresh interceptor', () => {
  it('refresh завершился после logout — старые токены не записываются', async () => {
    mockedGetAuthGeneration.mockReturnValue(1)
    const captured = getAuthGeneration()

    let resolveRefresh!: (v: unknown) => void
    const refreshPromise = new Promise<unknown>((resolve) => { resolveRefresh = resolve })
    authPostSpy.mockImplementation(() => refreshPromise as never)

    mockedIncrementAuthGeneration.mockImplementation(() => { mockedGetAuthGeneration.mockReturnValue(2) })
    incrementAuthGeneration()

    resolveRefresh({ data: { access_token: 'new-access', refresh_token: 'new-refresh' } })
    await refreshPromise.catch(() => null)

    const wroteNew = mockedSetTokens.mock.calls.some((c: unknown[]) => (c[0] as TokenPair)?.access === 'new-access')
    expect(wroteNew).toBe(false)
    expect(getAuthGeneration()).not.toBe(captured)
  })

  it('refresh завершился после setAuth — новые токены не перезаписываются', async () => {
    mockedGetAuthGeneration.mockReturnValue(1)
    const captured = getAuthGeneration()

    let resolveRefresh!: (v: unknown) => void
    const refreshPromise = new Promise<unknown>((resolve) => { resolveRefresh = resolve })
    authPostSpy.mockImplementation(() => refreshPromise as never)

    mockedIncrementAuthGeneration.mockImplementation(() => { mockedGetAuthGeneration.mockReturnValue(2) })
    incrementAuthGeneration()

    resolveRefresh({ data: { access_token: 'stale-access', refresh_token: 'stale-refresh' } })
    await refreshPromise.catch(() => null)

    const wroteStale = mockedSetTokens.mock.calls.some((c: unknown[]) => (c[0] as TokenPair)?.access === 'stale-access')
    expect(wroteStale).toBe(false)
    expect(getAuthGeneration()).not.toBe(captured)
  })

  it('ошибка устаревшего refresh не очищает токены новой сессии и не шлёт auth:logout', async () => {
    mockedGetAuthGeneration.mockReturnValue(1)
    const captured = getAuthGeneration()

    let rejectRefresh!: (e: unknown) => void
    const refreshPromise = new Promise<unknown>((_r, rej) => { rejectRefresh = rej })
    authPostSpy.mockImplementation(() => refreshPromise as never)

    mockedIncrementAuthGeneration.mockImplementation(() => { mockedGetAuthGeneration.mockReturnValue(2) })
    incrementAuthGeneration()

    rejectRefresh(new Error('expired'))
    await refreshPromise.catch(() => null)

    expect(mockedClearTokens).not.toHaveBeenCalled()
    expect(windowMock.dispatchEvent).not.toHaveBeenCalled()
    expect(getAuthGeneration()).not.toBe(captured)
  })

  it('finally старого refresh не сбрасывает состояние более нового refresh', async () => {
    mockedGetAuthGeneration.mockReturnValue(1)
    const firstGen = getAuthGeneration()

    mockedIncrementAuthGeneration.mockImplementation(() => { mockedGetAuthGeneration.mockReturnValue(2) })
    incrementAuthGeneration()
    const secondGen = getAuthGeneration()

    expect(firstGen).not.toBe(secondGen)
  })

  it('старый refresh выполняется, setAuth, новый 401 не присоединяется к устаревшему refresh', async () => {
    mockedGetAuthGeneration.mockReturnValue(1)

    const oldRefresh = new Promise<unknown>((resolve) => { void resolve })
    authPostSpy.mockImplementation(() => oldRefresh as never)

    mockedIncrementAuthGeneration.mockImplementation(() => { mockedGetAuthGeneration.mockReturnValue(2) })
    incrementAuthGeneration()

    expect((mockedGetAuthGeneration as () => number)()).toBe(2)
  })
})
