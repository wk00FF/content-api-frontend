import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { useAuthStore } from '@/store/auth'
import { incrementAuthGeneration } from '@/lib/authGeneration'
import type { Comment } from '@/types/comment'
import { likeComment, unlikeComment } from '@/api/comments'
import { likeArticle, unlikeArticle } from '@/api/articles'
import { useArticleLike } from './useLike'
import { useCommentLike } from './useLike'
import { toast } from 'sonner'

vi.mock('@/api/comments', () => ({
  likeComment: vi.fn(),
  unlikeComment: vi.fn(),
}))

vi.mock('@/api/articles', () => ({
  likeArticle: vi.fn(),
  unlikeArticle: vi.fn(),
}))

const mockedLikeComment = vi.mocked(likeComment)
const mockedUnlikeComment = vi.mocked(unlikeComment)
const mockedLikeArticle = vi.mocked(likeArticle)
const mockedUnlikeArticle = vi.mocked(unlikeArticle)

const articleId = 1
const commentId = 10

const initialComments: Comment[] = [
  {
    id: commentId,
    text: 'Комментарий',
    article_id: articleId,
    depth: 0,
    likes_count: 3,
    is_liked: false,
    replies: [],
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
]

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

describe('useCommentLike: авторизационный барьер', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    vi.clearAllMocks()
    mockedLikeComment.mockResolvedValue({ likes_count: 4, is_liked: true } as never)
    mockedUnlikeComment.mockResolvedValue({ likes_count: 2, is_liked: false } as never)

    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    })
    queryClient.setQueryData<Comment[]>(['article-comments', articleId], initialComments)
    setAuthenticated(false)
  })

  afterEach(() => {
    queryClient.clear()
  })

  function getHook() {
    return renderHookComponent(() => useCommentLike(articleId, commentId), queryClient)
  }

  it('не запускает optimistic update и не вызывает API при isAuthenticated=false', () => {
    const hook = getHook()
    const before = queryClient.getQueryData<Comment[]>(['article-comments', articleId])

    expect(() => hook.mutate(true)).not.toThrow()

    expect(mockedLikeComment).not.toHaveBeenCalled()
    expect(mockedUnlikeComment).not.toHaveBeenCalled()
    expect(queryClient.getQueryData<Comment[]>(['article-comments', articleId])).toEqual(before)
  })

  it('mutate не создаёт unhandled rejection при isAuthenticated=false', async () => {
    const hook = getHook()

    const unhandled: unknown[] = []
    const onUnhandled = (reason: unknown) => {
      unhandled.push(reason)
    }
    const nodeProcess = globalThis as unknown as { process?: { on: (event: string, handler: (reason: unknown) => void) => void; off: (event: string, handler: (reason: unknown) => void) => void } }
    nodeProcess.process?.on('unhandledRejection', onUnhandled)

    try {
      expect(() => hook.mutate(true)).not.toThrow()
      await new Promise((resolve) => setTimeout(resolve, 0))
      expect(unhandled).toEqual([])
    } finally {
      nodeProcess.process?.off('unhandledRejection', onUnhandled)
    }
  })

  it('mutateAsync возвращает rejected Promise при isAuthenticated=false', async () => {
    const hook = getHook()

    const promise = hook.mutateAsync(true)

    await expect(promise).rejects.toThrow('not authenticated')
    expect(mockedLikeComment).not.toHaveBeenCalled()
    expect(mockedUnlikeComment).not.toHaveBeenCalled()
    expect(queryClient.getQueryData<Comment[]>(['article-comments', articleId])).toEqual(initialComments)
  })
})

describe('useCommentLike: race-condition смены сессии', () => {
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
    queryClient.setQueryData<Comment[]>(['article-comments', articleId], initialComments)
  })

  afterEach(() => {
    queryClient.clear()
    setAuthenticated(false)
  })

  function getHook() {
    return renderHookComponent(() => useCommentLike(articleId, commentId), queryClient)
  }

  it('задача ждёт в очереди, затем logout — старая операция не вызывает API и не меняет кеш', async () => {
    const hook = getHook()
    const before = queryClient.getQueryData<Comment[]>(['article-comments', articleId])

    mockedLikeComment.mockImplementation(() => new Promise(() => {}))

    const promise = hook.mutateAsync(true)

    setAuthenticated(false)

    await expect(promise).rejects.toThrow('stale auth generation')
    expect(mockedLikeComment).not.toHaveBeenCalled()
    expect(queryClient.getQueryData<Comment[]>(['article-comments', articleId])).toEqual(before)
  })

  it('задача ждёт в очереди, затем logout + login другого пользователя — старая операция не меняет кеш новой сессии', async () => {
    const hook = getHook()
    const before = queryClient.getQueryData<Comment[]>(['article-comments', articleId])

    mockedLikeComment.mockImplementation(() => new Promise(() => {}))

    const promise = hook.mutateAsync(true)

    setAuthenticated(false)
    setAuthenticated(true)

    await expect(promise).rejects.toThrow('stale auth generation')
    expect(mockedLikeComment).not.toHaveBeenCalled()
    expect(queryClient.getQueryData<Comment[]>(['article-comments', articleId])).toEqual(before)
  })

  it('старая операция не вызывает API и не меняет кеш новой сессии после смены поколения', async () => {
    const hook = getHook()

    mockedLikeComment.mockImplementation(() => new Promise(() => {}))

    const promise = hook.mutateAsync(true)

    incrementAuthGeneration()

    await expect(promise).rejects.toThrow('stale auth generation')
    expect(mockedLikeComment).not.toHaveBeenCalled()
    expect(queryClient.getQueryData<Comment[]>(['article-comments', articleId])).toEqual(initialComments)
  })

  it('смена поколения во время await cancelQueries не приводит к изменению кеша', async () => {
    const hook = getHook()

    let resolveCancel!: () => void
    vi.spyOn(queryClient, 'cancelQueries').mockImplementation(() => {
      return new Promise<void>((resolve) => {
        resolveCancel = resolve
      })
    })

    mockedLikeComment.mockResolvedValue({ likes_count: 4, is_liked: true } as never)

    const promise = hook.mutateAsync(true)

    await new Promise((resolve) => setTimeout(resolve, 0))

    incrementAuthGeneration()

    resolveCancel()

    await expect(promise).rejects.toThrow('stale auth generation')
    expect(mockedLikeComment).not.toHaveBeenCalled()
    expect(queryClient.getQueryData<Comment[]>(['article-comments', articleId])).toEqual(initialComments)
  })

  it('завершение старого API-запроса после смены сессии не вызывает rollback, toast или invalidateQueries', async () => {
    const hook = getHook()

    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries').mockImplementation(() => Promise.resolve())

    let resolveApi!: () => void
    mockedLikeComment.mockImplementation(() => new Promise<never>((resolve) => {
      resolveApi = resolve as () => void
    }))

    const promise = hook.mutateAsync(true)

    await new Promise((resolve) => setTimeout(resolve, 0))

    incrementAuthGeneration()

    resolveApi()

    await expect(promise).rejects.toThrow('stale auth generation')
    expect(mockedLikeComment).toHaveBeenCalledTimes(1)
    expect(queryClient.getQueryData<Comment[]>(['article-comments', articleId])).toEqual(initialComments)
    expect(invalidateSpy).not.toHaveBeenCalled()

    invalidateSpy.mockRestore()
  })

  it('ошибка API после mutateAsync(true): кеш не изменился, invalidateQueries и toast.error не вызывались', async () => {
    const hook = getHook()

    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries').mockImplementation(() => Promise.resolve())
    vi.spyOn(toast, 'error')

    const deferred: { reject: (reason: unknown) => void } = { reject: () => {} }
    mockedLikeComment.mockImplementation(() =>
      new Promise<never>((_resolve, reject) => {
        deferred.reject = reject
      }),
    )

    const promise = hook.mutateAsync(true)

    await new Promise((resolve) => setTimeout(resolve, 0))

    incrementAuthGeneration()

    deferred.reject(new Error('API error'))

    await expect(promise).rejects.toThrow()

    expect(mockedLikeComment).toHaveBeenCalledTimes(1)
    expect(queryClient.getQueryData<Comment[]>(['article-comments', articleId])).toEqual(initialComments)
    expect(invalidateSpy).not.toHaveBeenCalled()
    expect(toast.error).not.toHaveBeenCalled()

    invalidateSpy.mockRestore()
  })
})

describe('useArticleLike: авторизационный барьер', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    vi.clearAllMocks()
    mockedLikeArticle.mockResolvedValue({ likes_count: 4, is_liked: true } as never)
    mockedUnlikeArticle.mockResolvedValue({ likes_count: 2, is_liked: false } as never)

    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    })
    queryClient.setQueryData(['article', articleId], { id: articleId, title: 'T', is_liked: false, likes_count: 3 } as never)
    queryClient.setQueryData(['articles'], { items: [{ id: articleId, title: 'T', is_liked: false, likes_count: 3 }] } as never)
    setAuthenticated(false)
  })

  afterEach(() => {
    queryClient.clear()
  })

  function getHook() {
    return renderHookComponent(() => useArticleLike(articleId), queryClient)
  }

  it('не запускает optimistic update и не вызывает API при isAuthenticated=false', () => {
    const hook = getHook()
    const before = queryClient.getQueryData(['article', articleId])

    expect(() => hook.mutate(true)).not.toThrow()

    expect(mockedLikeArticle).not.toHaveBeenCalled()
    expect(mockedUnlikeArticle).not.toHaveBeenCalled()
    expect(queryClient.getQueryData(['article', articleId])).toEqual(before)
  })

  it('mutate не создаёт unhandled rejection при isAuthenticated=false', async () => {
    const hook = getHook()

    const unhandled: unknown[] = []
    const onUnhandled = (reason: unknown) => {
      unhandled.push(reason)
    }
    const nodeProcess = globalThis as unknown as { process?: { on: (event: string, handler: (reason: unknown) => void) => void; off: (event: string, handler: (reason: unknown) => void) => void } }
    nodeProcess.process?.on('unhandledRejection', onUnhandled)

    try {
      expect(() => hook.mutate(true)).not.toThrow()
      await new Promise((resolve) => setTimeout(resolve, 0))
      expect(unhandled).toEqual([])
    } finally {
      nodeProcess.process?.off('unhandledRejection', onUnhandled)
    }
  })

  it('mutateAsync возвращает rejected Promise при isAuthenticated=false', async () => {
    const hook = getHook()

    const promise = hook.mutateAsync(true)

    await expect(promise).rejects.toThrow('not authenticated')
    expect(mockedLikeArticle).not.toHaveBeenCalled()
    expect(mockedUnlikeArticle).not.toHaveBeenCalled()
    expect(queryClient.getQueryData(['article', articleId])).toEqual({ id: articleId, title: 'T', is_liked: false, likes_count: 3 })
  })
})

describe('useArticleLike: race-condition смены сессии', () => {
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
    queryClient.setQueryData(['article', articleId], { id: articleId, title: 'T', is_liked: false, likes_count: 3 } as never)
    queryClient.setQueryData(['articles'], { items: [{ id: articleId, title: 'T', is_liked: false, likes_count: 3 }] } as never)
  })

  afterEach(() => {
    queryClient.clear()
    setAuthenticated(false)
  })

  function getHook() {
    return renderHookComponent(() => useArticleLike(articleId), queryClient)
  }

  it('задача ждёт в очереди, затем logout — старая операция не вызывает API и не меняет кеш', async () => {
    const hook = getHook()
    const before = queryClient.getQueryData(['article', articleId])

    mockedLikeArticle.mockImplementation(() => new Promise(() => {}))

    const promise = hook.mutateAsync(true)

    setAuthenticated(false)

    await expect(promise).rejects.toThrow('stale auth generation')
    expect(mockedLikeArticle).not.toHaveBeenCalled()
    expect(queryClient.getQueryData(['article', articleId])).toEqual(before)
  })

  it('задача ждёт в очереди, затем logout + login другого пользователя — старая операция не меняет кеш новой сессии', async () => {
    const hook = getHook()
    const before = queryClient.getQueryData(['article', articleId])

    mockedLikeArticle.mockImplementation(() => new Promise(() => {}))

    const promise = hook.mutateAsync(true)

    setAuthenticated(false)
    setAuthenticated(true)

    await expect(promise).rejects.toThrow('stale auth generation')
    expect(mockedLikeArticle).not.toHaveBeenCalled()
    expect(queryClient.getQueryData(['article', articleId])).toEqual(before)
  })

  it('старая операция не вызывает API и не меняет кеш новой сессии после смены поколения', async () => {
    const hook = getHook()

    mockedLikeArticle.mockImplementation(() => new Promise(() => {}))

    const promise = hook.mutateAsync(true)

    incrementAuthGeneration()

    await expect(promise).rejects.toThrow('stale auth generation')
    expect(mockedLikeArticle).not.toHaveBeenCalled()
    expect(queryClient.getQueryData(['article', articleId])).toEqual({ id: articleId, title: 'T', is_liked: false, likes_count: 3 })
  })

  it('смена поколения во время await cancelQueries не приводит к изменению кеша', async () => {
    const hook = getHook()

    let resolveCancel!: () => void
    vi.spyOn(queryClient, 'cancelQueries').mockImplementation(() => {
      return new Promise<void>((resolve) => {
        resolveCancel = resolve
      })
    })

    mockedLikeArticle.mockResolvedValue({ likes_count: 4, is_liked: true } as never)

    const promise = hook.mutateAsync(true)

    await new Promise((resolve) => setTimeout(resolve, 0))

    incrementAuthGeneration()

    resolveCancel()

    await expect(promise).rejects.toThrow('stale auth generation')
    expect(mockedLikeArticle).not.toHaveBeenCalled()
    expect(queryClient.getQueryData(['article', articleId])).toEqual({ id: articleId, title: 'T', is_liked: false, likes_count: 3 })
  })

  it('завершение старого API-запроса после смены сессии не вызывает rollback, toast или invalidateQueries', async () => {
    const hook = getHook()

    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries').mockImplementation(() => Promise.resolve())

    let resolveApi!: () => void
    mockedLikeArticle.mockImplementation(() => new Promise<never>((resolve) => {
      resolveApi = resolve as () => void
    }))

    const promise = hook.mutateAsync(true)

    await new Promise((resolve) => setTimeout(resolve, 0))

    incrementAuthGeneration()

    resolveApi()

    await expect(promise).rejects.toThrow('stale auth generation')
    expect(mockedLikeArticle).toHaveBeenCalledTimes(1)
    expect(queryClient.getQueryData(['article', articleId])).toEqual({ id: articleId, title: 'T', is_liked: false, likes_count: 3 })
    expect(invalidateSpy).not.toHaveBeenCalled()

    invalidateSpy.mockRestore()
  })
})
