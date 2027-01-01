/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios'

const windowMock = {
  dispatchEvent: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
}
Object.defineProperty(globalThis, 'window', { value: windowMock, writable: true })

import { getAuthGeneration, incrementAuthGeneration } from '@/lib/authGeneration'
import { getAccessToken, getRefreshToken, setTokens, clearTokens } from '@/lib/tokens'
import { apiClient, authClient } from '@/api/client'

vi.mock('@/lib/authGeneration', () => ({
  getAuthGeneration: vi.fn(() => 0),
  incrementAuthGeneration: vi.fn(() => 1),
  resetAuthGeneration: vi.fn(),
}))

vi.mock('@/lib/tokens', () => ({
  getAccessToken: vi.fn(() => 'access-old'),
  getRefreshToken: vi.fn(() => 'refresh-old'),
  setTokens: vi.fn(),
  clearTokens: vi.fn(),
}))

const mockedGetAuthGeneration = getAuthGeneration as any
const mockedIncrementAuthGeneration = incrementAuthGeneration as any
const mockedGetAccessToken = getAccessToken as any
const mockedGetRefreshToken = getRefreshToken as any
const mockedSetTokens = setTokens as any
const mockedClearTokens = clearTokens as any

function makeResponse(config: InternalAxiosRequestConfig, data: unknown = {}, status = 200): AxiosResponse {
  return { data, status, statusText: 'OK', headers: {}, config } as AxiosResponse
}

function makeError(config: InternalAxiosRequestConfig, status = 401) {
  const err = new Error('Request failed') as Error & { config: InternalAxiosRequestConfig; response: AxiosResponse; isAxiosError: boolean }
  err.config = config
  err.response = { status, data: {}, headers: {}, config } as AxiosResponse
  err.isAxiosError = true
  return err
}

type Transport = (config: InternalAxiosRequestConfig) => Promise<AxiosResponse> | AxiosResponse

let transportHandler: Transport

function installAdapter(instance: any) {
  instance.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    return transportHandler(config)
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: any) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function tick() {
  return new Promise((r) => setTimeout(r, 0))
}

beforeEach(() => {
  vi.resetAllMocks()
  mockedGetAuthGeneration.mockReturnValue(0)
  mockedIncrementAuthGeneration.mockImplementation(() => {
    const next = mockedGetAuthGeneration() + 1
    mockedGetAuthGeneration.mockReturnValue(next)
    return next
  })
  mockedGetAccessToken.mockReturnValue('access-old')
  mockedGetRefreshToken.mockReturnValue('refresh-old')
  windowMock.dispatchEvent.mockClear()
  installAdapter(apiClient)
  installAdapter(authClient)
  transportHandler = async (config) => makeResponse(config, {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Axios refresh interceptor — real HTTP', () => {
  it('параллельные 401 одного поколения используют общий refresh', async () => {
    const refresh = deferred<AxiosResponse>()
    let refreshCalls = 0

    transportHandler = async (config) => {
      if (config.url?.includes('/auth/refresh')) {
        refreshCalls += 1
        return refresh.promise
      }
      if (!(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried) {
        ;(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried = true
        throw makeError(config, 401)
      }
      return makeResponse(config, { ok: true })
    }

    const p1 = apiClient.get('/data1')
    const p2 = apiClient.get('/data2')

    await tick()
    expect(refreshCalls).toBe(1)

    refresh.resolve(makeResponse({ url: '/auth/refresh' } as InternalAxiosRequestConfig, { access_token: 'new-access', refresh_token: 'new-refresh' }))
    const [r1, r2] = await Promise.all([p1, p2])

    expect(r1.data).toEqual({ ok: true })
    expect(r2.data).toEqual({ ok: true })
    expect(refreshCalls).toBe(1)
    expect(mockedSetTokens).toHaveBeenCalledWith({ access: 'new-access', refresh: 'new-refresh' })
  })

  it('logout во время refresh: старый refresh не записывает токены', async () => {
    const refresh = deferred<AxiosResponse>()
    let refreshCalls = 0

    transportHandler = async (config) => {
      if (config.url?.includes('/auth/refresh')) {
        refreshCalls += 1
        return refresh.promise
      }
      if (!(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried) {
        ;(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried = true
        throw makeError(config, 401)
      }
      return makeResponse(config, { ok: true })
    }

    const p = apiClient.get('/data')
    await tick()
    expect(refreshCalls).toBe(1)

    mockedIncrementAuthGeneration()
    refresh.resolve(makeResponse({ url: '/auth/refresh' } as InternalAxiosRequestConfig, { access_token: 'stale', refresh_token: 'stale-r' }))

    await expect(p).rejects.toMatchObject({ response: { status: 401 } })
    expect(mockedSetTokens).not.toHaveBeenCalledWith({ access: 'stale', refresh: 'stale-r' })
  })

  it('setAuth во время refresh: новые токены не перезаписываются', async () => {
    const refresh = deferred<AxiosResponse>()
    let refreshCalls = 0

    transportHandler = async (config) => {
      if (config.url?.includes('/auth/refresh')) {
        refreshCalls += 1
        return refresh.promise
      }
      if (!(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried) {
        ;(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried = true
        throw makeError(config, 401)
      }
      return makeResponse(config, { ok: true })
    }

    const p = apiClient.get('/data')
    await tick()
    expect(refreshCalls).toBe(1)

    mockedIncrementAuthGeneration()
    refresh.resolve(makeResponse({ url: '/auth/refresh' } as InternalAxiosRequestConfig, { access_token: 'stale', refresh_token: 'stale-r' }))

    await expect(p).rejects.toMatchObject({ response: { status: 401 } })
    expect(mockedSetTokens).not.toHaveBeenCalledWith({ access: 'stale', refresh: 'stale-r' })
  })

  it('ошибка устаревшего refresh не очищает токены и не шлёт logout', async () => {
    const refresh = deferred<AxiosResponse>()
    let refreshCalls = 0

    transportHandler = async (config) => {
      if (config.url?.includes('/auth/refresh')) {
        refreshCalls += 1
        return refresh.promise
      }
      if (!(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried) {
        ;(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried = true
        throw makeError(config, 401)
      }
      return makeResponse(config, { ok: true })
    }

    const p = apiClient.get('/data')
    await tick()
    expect(refreshCalls).toBe(1)

    mockedIncrementAuthGeneration()
    refresh.reject(new Error('expired'))

    await expect(p).rejects.toMatchObject({ response: { status: 401 } })
    expect(mockedClearTokens).not.toHaveBeenCalled()
    expect(windowMock.dispatchEvent).not.toHaveBeenCalledWith(expect.objectContaining({ type: 'auth:logout' }))
  })

  it('старый refresh завершается после запуска нового — состояние не сбрасывается', async () => {
    const firstRefresh = deferred<AxiosResponse>()
    const secondRefresh = deferred<AxiosResponse>()
    let refreshCalls = 0

    transportHandler = async (config) => {
      if (config.url?.includes('/auth/refresh')) {
        refreshCalls += 1
        return refreshCalls === 1 ? firstRefresh.promise : secondRefresh.promise
      }
      if (!(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried) {
        ;(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried = true
        throw makeError(config, 401)
      }
      return makeResponse(config, { ok: true })
    }

    const p1 = apiClient.get('/data1')
    await tick()
    expect(refreshCalls).toBe(1)

    mockedIncrementAuthGeneration()
    const p2 = apiClient.get('/data2')
    await tick()
    expect(refreshCalls).toBe(2)

    firstRefresh.resolve(makeResponse({ url: '/auth/refresh' } as InternalAxiosRequestConfig, { access_token: 'stale', refresh_token: 'stale-r' }))
    secondRefresh.resolve(makeResponse({ url: '/auth/refresh' } as InternalAxiosRequestConfig, { access_token: 'new', refresh_token: 'new-r' }))

    await expect(p1).rejects.toMatchObject({ response: { status: 401 } })
    await expect(p2).resolves.toMatchObject({ data: { ok: true } })
    expect(mockedSetTokens).toHaveBeenCalledWith({ access: 'new', refresh: 'new-r' })
  })

  it('новый 401 после setAuth не присоединяется к старому refresh', async () => {
    const oldRefresh = deferred<AxiosResponse>()
    const newRefresh = deferred<AxiosResponse>()
    let refreshCalls = 0

    transportHandler = async (config) => {
      if (config.url?.includes('/auth/refresh')) {
        refreshCalls += 1
        return refreshCalls === 1 ? oldRefresh.promise : newRefresh.promise
      }
      if (!(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried) {
        ;(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried = true
        throw makeError(config, 401)
      }
      return makeResponse(config, { ok: true })
    }

    const p1 = apiClient.get('/data1')
    await tick()
    expect(refreshCalls).toBe(1)

    mockedIncrementAuthGeneration()
    const p2 = apiClient.get('/data2')
    await tick()
    expect(refreshCalls).toBe(2)

    oldRefresh.resolve(makeResponse({ url: '/auth/refresh' } as InternalAxiosRequestConfig, { access_token: 'stale', refresh_token: 'stale-r' }))
    newRefresh.resolve(makeResponse({ url: '/auth/refresh' } as InternalAxiosRequestConfig, { access_token: 'new', refresh_token: 'new-r' }))

    await expect(p1).rejects.toMatchObject({ response: { status: 401 } })
    await expect(p2).resolves.toMatchObject({ data: { ok: true } })
    expect(mockedSetTokens).toHaveBeenCalledWith({ access: 'new', refresh: 'new-r' })
  })

  it('после завершения всех запросов состояние не заблокировано (повторный 401 работает)', async () => {
    transportHandler = async (config) => {
      if (config.url?.includes('/auth/refresh')) {
        return makeResponse({ url: '/auth/refresh' } as InternalAxiosRequestConfig, { access_token: 'new-access', refresh_token: 'new-refresh' })
      }
      if (!(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried) {
        ;(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried = true
        throw makeError(config, 401)
      }
      return makeResponse(config, { ok: true })
    }

    const r1 = await apiClient.get('/data1')
    expect(r1.data).toEqual({ ok: true })

    const r2 = await apiClient.get('/data2')
    expect(r2.data).toEqual({ ok: true })

    expect(mockedSetTokens).toHaveBeenCalledWith({ access: 'new-access', refresh: 'new-refresh' })
  })

  it('отсутствует access_token: не записывает токены, очищает старые, шлёт logout', async () => {
    const refresh = deferred<AxiosResponse>()

    transportHandler = async (config) => {
      if (config.url?.includes('/auth/refresh')) {
        return refresh.promise
      }
      if (!(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried) {
        ;(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried = true
        throw makeError(config, 401)
      }
      return makeResponse(config, { ok: true })
    }

    const p = apiClient.get('/data')
    await tick()
    refresh.resolve(makeResponse({ url: '/auth/refresh' } as InternalAxiosRequestConfig, { refresh_token: 'new-refresh' }))

    await expect(p).rejects.toMatchObject({ response: { status: 401 } })
    expect(mockedSetTokens).not.toHaveBeenCalled()
    expect(mockedClearTokens).toHaveBeenCalled()
    expect(windowMock.dispatchEvent).toHaveBeenCalledWith(expect.objectContaining({ type: 'auth:logout' }))
  })

  it('отсутствует refresh_token: не записывает токены, очищает старые, шлёт logout', async () => {
    const refresh = deferred<AxiosResponse>()

    transportHandler = async (config) => {
      if (config.url?.includes('/auth/refresh')) {
        return refresh.promise
      }
      if (!(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried) {
        ;(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried = true
        throw makeError(config, 401)
      }
      return makeResponse(config, { ok: true })
    }

    const p = apiClient.get('/data')
    await tick()
    refresh.resolve(makeResponse({ url: '/auth/refresh' } as InternalAxiosRequestConfig, { access_token: 'new-access' }))

    await expect(p).rejects.toMatchObject({ response: { status: 401 } })
    expect(mockedSetTokens).not.toHaveBeenCalled()
    expect(mockedClearTokens).toHaveBeenCalled()
    expect(windowMock.dispatchEvent).toHaveBeenCalledWith(expect.objectContaining({ type: 'auth:logout' }))
  })

  it('access_token пустой: не записывает токены, очищает старые, шлёт logout', async () => {
    const refresh = deferred<AxiosResponse>()

    transportHandler = async (config) => {
      if (config.url?.includes('/auth/refresh')) {
        return refresh.promise
      }
      if (!(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried) {
        ;(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried = true
        throw makeError(config, 401)
      }
      return makeResponse(config, { ok: true })
    }

    const p = apiClient.get('/data')
    await tick()
    refresh.resolve(makeResponse({ url: '/auth/refresh' } as InternalAxiosRequestConfig, { access_token: '', refresh_token: 'new-refresh' }))

    await expect(p).rejects.toMatchObject({ response: { status: 401 } })
    expect(mockedSetTokens).not.toHaveBeenCalled()
    expect(mockedClearTokens).toHaveBeenCalled()
    expect(windowMock.dispatchEvent).toHaveBeenCalledWith(expect.objectContaining({ type: 'auth:logout' }))
  })

  it('refresh_token пустой: не записывает токены, очищает старые, шлёт logout', async () => {
    const refresh = deferred<AxiosResponse>()

    transportHandler = async (config) => {
      if (config.url?.includes('/auth/refresh')) {
        return refresh.promise
      }
      if (!(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried) {
        ;(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried = true
        throw makeError(config, 401)
      }
      return makeResponse(config, { ok: true })
    }

    const p = apiClient.get('/data')
    await tick()
    refresh.resolve(makeResponse({ url: '/auth/refresh' } as InternalAxiosRequestConfig, { access_token: 'new-access', refresh_token: '' }))

    await expect(p).rejects.toMatchObject({ response: { status: 401 } })
    expect(mockedSetTokens).not.toHaveBeenCalled()
    expect(mockedClearTokens).toHaveBeenCalled()
    expect(windowMock.dispatchEvent).toHaveBeenCalledWith(expect.objectContaining({ type: 'auth:logout' }))
  })

  it('некорректный ответ не записывает токены и завершает сессию', async () => {
    const refresh = deferred<AxiosResponse>()

    transportHandler = async (config) => {
      if (config.url?.includes('/auth/refresh')) {
        return refresh.promise
      }
      if (!(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried) {
        ;(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried = true
        throw makeError(config, 401)
      }
      return makeResponse(config, { ok: true })
    }

    const p = apiClient.get('/data')
    await tick()
    refresh.resolve(makeResponse({ url: '/auth/refresh' } as InternalAxiosRequestConfig, { access_token: 123, refresh_token: null }))

    await expect(p).rejects.toMatchObject({ response: { status: 401 } })
    expect(mockedSetTokens).not.toHaveBeenCalled()
    expect(mockedClearTokens).toHaveBeenCalled()
    expect(windowMock.dispatchEvent).toHaveBeenCalledWith(expect.objectContaining({ type: 'auth:logout' }))
  })

  it('некорректный ответ старого поколения не затрагивает новую сессию', async () => {
    const refresh = deferred<AxiosResponse>()

    transportHandler = async (config) => {
      if (config.url?.includes('/auth/refresh')) {
        return refresh.promise
      }
      if (!(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried) {
        ;(config as InternalAxiosRequestConfig & { _retried?: boolean })._retried = true
        throw makeError(config, 401)
      }
      return makeResponse(config, { ok: true })
    }

    const p = apiClient.get('/data')
    await tick()
    mockedIncrementAuthGeneration()
    refresh.resolve(makeResponse({ url: '/auth/refresh' } as InternalAxiosRequestConfig, { access_token: '', refresh_token: 'new-refresh' }))

    await expect(p).rejects.toMatchObject({ response: { status: 401 } })
    expect(mockedSetTokens).not.toHaveBeenCalled()
    expect(mockedClearTokens).not.toHaveBeenCalled()
    expect(windowMock.dispatchEvent).not.toHaveBeenCalledWith(expect.objectContaining({ type: 'auth:logout' }))
  })
})

describe('Axios timeout', () => {
  it('оба Axios-инстанса имеют timeout 15000', () => {
    expect(apiClient.defaults.timeout).toBe(15000)
    expect(authClient.defaults.timeout).toBe(15000)
  })

  it('запрос с превышенным временем ожидания корректно отклоняется', async () => {
    transportHandler = async (config) => {
      const err = new Error('timeout of 15000ms exceeded') as Error & {
        config: InternalAxiosRequestConfig
        code: string
        isAxiosError: boolean
      }
      err.config = config
      err.code = 'ECONNABORTED'
      err.isAxiosError = true
      throw err
    }

    await expect(apiClient.get('/data')).rejects.toMatchObject({
      code: 'ECONNABORTED',
    })
  })

  it('timeout не запускает бесконечный refresh/retry', async () => {
    let refreshCalls = 0

    transportHandler = async (config) => {
      if (config.url?.includes('/auth/refresh')) {
        refreshCalls += 1
        return makeResponse(
          { url: '/auth/refresh' } as InternalAxiosRequestConfig,
          { access_token: 'new', refresh_token: 'new-r' },
        )
      }
      const err = new Error('timeout of 15000ms exceeded') as Error & {
        config: InternalAxiosRequestConfig
        code: string
        isAxiosError: boolean
      }
      err.config = config
      err.code = 'ECONNABORTED'
      err.isAxiosError = true
      throw err
    }

    await expect(apiClient.get('/data')).rejects.toMatchObject({
      code: 'ECONNABORTED',
    })

    expect(refreshCalls).toBe(0)
  })
})
