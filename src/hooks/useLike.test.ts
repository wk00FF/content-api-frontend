import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { useAuthStore } from '@/store/auth'
import type { Comment } from '@/types/comment'
import { likeComment, unlikeComment } from '@/api/comments'
import { useCommentLike } from './useLike'

vi.mock('@/api/comments', () => ({
  likeComment: vi.fn(),
  unlikeComment: vi.fn(),
}))

const mockedLikeComment = vi.mocked(likeComment)
const mockedUnlikeComment = vi.mocked(unlikeComment)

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
    useAuthStore.setState({
      user: null,
      token: null,
      isAuthenticated: false,
      isInitialized: true,
    })
  }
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
    let hookResult: ReturnType<typeof useCommentLike> | null = null
    function Component() {
      hookResult = useCommentLike(articleId, commentId)
      return null
    }
    renderToString(
      createElement(QueryClientProvider, { client: queryClient }, createElement(Component)),
    )
    return hookResult!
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