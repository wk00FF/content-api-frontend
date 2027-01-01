import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { useAuthStore } from '@/store/auth'
import { incrementAuthGeneration } from '@/lib/authGeneration'
import { createArticle } from '@/api/articles'
import { useCreateArticle } from './useArticleMutations'
import { toast } from 'sonner'

vi.mock('@/api/articles', () => ({
  createArticle: vi.fn(),
  deleteArticle: vi.fn(),
  deleteCover: vi.fn(),
  updateArticle: vi.fn(),
}))

const mockedCreateArticle = vi.mocked(createArticle)

function setAuthenticated(isAuthenticated: boolean) {
  if (isAuthenticated) {
    useAuthStore.setState({
      user: { id: 1, name: 'User', email: 'user@test.com', is_active: true, is_superuser: false, created_at: '2024-01-01T00:00:00Z' } as never,
      token: 'access',
      isAuthenticated: true,
      isInitialized: true,
    })
  } else {
    incrementAuthGeneration()
    useAuthStore.setState({
      user: null,
      token: null,
      isAuthenticated: false,
      isInitialized: true,
    })
  }
}

function renderHookComponent<T>(Component: () => T, queryClient: QueryClient): T {
  let result: T | null = null
  function Wrapper() {
    result = Component()
    return null
  }
  renderToString(
    createElement(QueryClientProvider, { client: queryClient }, createElement(Wrapper)),
  )
  return result!
}

describe('useArticleMutations: защита старой mutation при смене auth-сессии', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    vi.clearAllMocks()
    incrementAuthGeneration()
    setAuthenticated(true)

    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    })
  })

  afterEach(() => {
    queryClient.clear()
    setAuthenticated(false)
  })

  function getHook() {
    return renderHookComponent(() => useCreateArticle(), queryClient)
  }

  it('успешное завершение старого запроса после смены сессии не инвалидирует кеш и не показывает toast.success', async () => {
    const hook = getHook()

    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries').mockImplementation(() => Promise.resolve())
    const toastSuccessSpy = vi.spyOn(toast, 'success')

    let resolveApi!: (value: unknown) => void
    mockedCreateArticle.mockImplementation(
      () => new Promise((resolve) => {
        resolveApi = resolve as (value: unknown) => void
      }),
    )

    const promise = hook.mutateAsync({ title: 'T', content: 'C' } as never)

    await new Promise((resolve) => setTimeout(resolve, 0))

    incrementAuthGeneration()

    resolveApi({ id: 1, title: 'T' })

    await expect(promise).resolves.toEqual({ id: 1, title: 'T' })

    expect(mockedCreateArticle).toHaveBeenCalledTimes(1)
    expect(invalidateSpy).not.toHaveBeenCalled()
    expect(toastSuccessSpy).not.toHaveBeenCalled()

    invalidateSpy.mockRestore()
    toastSuccessSpy.mockRestore()
  })

  it('ошибка старого запроса после смены сессии не показывает toast.error', async () => {
    const hook = getHook()

    const toastErrorSpy = vi.spyOn(toast, 'error')

    const deferred: { reject: (reason: unknown) => void } = { reject: () => {} }
    mockedCreateArticle.mockImplementation(
      () => new Promise<never>((_resolve, reject) => {
        deferred.reject = reject
      }),
    )

    const promise = hook.mutateAsync({ title: 'T', content: 'C' } as never)

    await new Promise((resolve) => setTimeout(resolve, 0))

    incrementAuthGeneration()

    deferred.reject(new Error('API error'))

    await expect(promise).rejects.toThrow()

    expect(mockedCreateArticle).toHaveBeenCalledTimes(1)
    expect(toastErrorSpy).not.toHaveBeenCalled()

    toastErrorSpy.mockRestore()
  })
})