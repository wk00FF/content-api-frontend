import { describe, it, expect, vi } from 'vitest'
import { QueryClient, QueryObserver } from '@tanstack/react-query'
import { applyArticleListEvent, applyArticleEvent, applyCommentEvent } from './handlers'
import type { WsMessage } from './types'

describe('applyArticleListEvent', () => {
  it('article_created invalidates articles queries and does not insert partial article', () => {
    const qc = new QueryClient()

    // seed a list cache
    qc.setQueryData(['articles', { limit: 10 }], { items: [], total: 0 })

    const invalidateSpy = vi.spyOn(qc, 'invalidateQueries')
    const setSpy = vi.spyOn(qc, 'setQueryData')

    const msg: WsMessage = {
      type: 'article_created',
      data: { id: 1, title: 'T', slug: 't' },
      event_id: 'e1',
      ts: '2026-01-01T00:00:00Z',
    }

    applyArticleListEvent(qc, msg)

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['articles'] })
    const data = qc.getQueryData(['articles', { limit: 10 }]) as { items: unknown[]; total: number }
    expect(data.items).toHaveLength(0)
    // setQueryData should not be called with new article data after seeding
    const setCalls = setSpy.mock.calls.filter(([key]) => JSON.stringify(key) !== JSON.stringify(['articles', { limit: 10 }]))
    expect(setCalls).toHaveLength(0)
  })

  it('article_updated still updates existing item', () => {
    const qc = new QueryClient()
    qc.setQueryData(['articles', { limit: 10 }], { items: [{ id: 1, title: 'Old' }], total: 1 })
    const msg: WsMessage = {
      type: 'article_updated',
      data: { id: 1, title: 'New' },
      event_id: 'e2',
      ts: '2026-01-01T00:00:00Z',
    }
    applyArticleListEvent(qc, msg)
    const data = qc.getQueryData(['articles', { limit: 10 }]) as { items: { title: string }[] }
    expect(data.items[0].title).toBe('New')
  })

  it('article_deleted removes item', () => {
    const qc = new QueryClient()
    qc.setQueryData(['articles', { limit: 10 }], { items: [{ id: 1, title: 'X' }], total: 1 })
    const msg: WsMessage = {
      type: 'article_deleted',
      data: { id: 1 },
      event_id: 'e3',
      ts: '2026-01-01T00:00:00Z',
    }
    applyArticleListEvent(qc, msg)
    const data = qc.getQueryData(['articles', { limit: 10 }]) as { items: unknown[]; total: number }
    expect(data.items).toHaveLength(0)
  })

  it('article_cover_updated updates cover_url in list cache', () => {
    const qc = new QueryClient()
    qc.setQueryData(['articles', { limit: 10 }], { items: [{ id: 1, title: 'X', cover_url: null }], total: 1 })
    const msg: WsMessage = {
      type: 'article_cover_updated',
      data: { id: 1, cover_url: '/media/cover.jpg' },
      event_id: 'e4',
      ts: '2026-01-01T00:00:00Z',
    }
    applyArticleListEvent(qc, msg)
    const data = qc.getQueryData(['articles', { limit: 10 }]) as { items: { cover_url: string | null }[] }
    expect(data.items[0].cover_url).toBe('/media/cover.jpg')
  })

  it('article_cover_deleted sets cover_url to null in list cache', () => {
    const qc = new QueryClient()
    qc.setQueryData(['articles', { limit: 10 }], { items: [{ id: 1, title: 'X', cover_url: '/media/cover.jpg' }], total: 1 })
    const msg: WsMessage = {
      type: 'article_cover_deleted',
      data: { id: 1 },
      event_id: 'e5',
      ts: '2026-01-01T00:00:00Z',
    }
    applyArticleListEvent(qc, msg)
    const data = qc.getQueryData(['articles', { limit: 10 }]) as { items: { cover_url: string | null }[]; total: number }
    expect(data.items).toHaveLength(1)
    expect(data.items[0].cover_url).toBeNull()
    expect(data.total).toBe(1)
  })
})

describe('applyArticleEvent', () => {
  it('article_cover_updated updates cover_url in article cache', () => {
    const qc = new QueryClient()
    qc.setQueryData(['article', 1], { id: 1, title: 'X', cover_url: null })
    const msg: WsMessage = {
      type: 'article_cover_updated',
      data: { id: 1, cover_url: '/media/cover.jpg' },
      event_id: 'e6',
      ts: '2026-01-01T00:00:00Z',
    }
    applyArticleEvent(qc, 1, msg)
    const data = qc.getQueryData(['article', 1]) as { cover_url: string | null }
    expect(data.cover_url).toBe('/media/cover.jpg')
  })

  it('article_cover_deleted sets cover_url to null in article cache', () => {
    const qc = new QueryClient()
    qc.setQueryData(['article', 1], { id: 1, title: 'X', cover_url: '/media/cover.jpg' })
    const msg: WsMessage = {
      type: 'article_cover_deleted',
      data: { id: 1 },
      event_id: 'e7',
      ts: '2026-01-01T00:00:00Z',
    }
    applyArticleEvent(qc, 1, msg)
    const data = qc.getQueryData(['article', 1]) as { cover_url: string | null }
    expect(data.cover_url).toBeNull()
  })

  it('article_updated preserves cached is_liked in list cache', () => {
    const qc = new QueryClient()
    qc.setQueryData(['articles', { limit: 10 }], { items: [{ id: 1, title: 'Old', is_liked: true }], total: 1 })
    const msg: WsMessage = {
      type: 'article_updated',
      data: { id: 1, title: 'New', is_liked: false },
      event_id: 'e8',
      ts: '2026-01-01T00:00:00Z',
    }
    applyArticleListEvent(qc, msg)
    const data = qc.getQueryData(['articles', { limit: 10 }]) as { items: { title: string; is_liked: boolean }[] }
    expect(data.items[0].title).toBe('New')
    expect(data.items[0].is_liked).toBe(true)
  })

  it('article_updated preserves cached is_liked in article cache', () => {
    const qc = new QueryClient()
    qc.setQueryData(['article', 1], { id: 1, title: 'Old', is_liked: true })
    const msg: WsMessage = {
      type: 'article_updated',
      data: { id: 1, title: 'New', is_liked: false },
      event_id: 'e9',
      ts: '2026-01-01T00:00:00Z',
    }
    applyArticleEvent(qc, 1, msg)
    const data = qc.getQueryData(['article', 1]) as { title: string; is_liked: boolean }
    expect(data.title).toBe('New')
    expect(data.is_liked).toBe(true)
  })

  it('article_deleted invalidates article query and removes comments cache for the same id', () => {
    const qc = new QueryClient()
    qc.setQueryData(['article', 1], { id: 1, title: 'X' })
    qc.setQueryData(['article-comments', 1], [{ id: 10, text: 'comment' }])
    const invalidateSpy = vi.spyOn(qc, 'invalidateQueries')
    const msg: WsMessage = {
      type: 'article_deleted',
      data: { id: 1 },
      event_id: 'e10',
      ts: '2026-01-01T00:00:00Z',
    }
    applyArticleEvent(qc, 1, msg)
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['article', 1] })
    expect(qc.getQueryData(['article-comments', 1])).toBeUndefined()
  })

  it('article_deleted with active observer refetches and ends in error state', async () => {
    const qc = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    })
    qc.setQueryData(['article', 1], { id: 1, title: 'X' })
    qc.setQueryData(['article-comments', 1], [{ id: 10, text: 'comment' }])
    const queryFn = vi.fn(async () => {
      throw new Error('404')
    })
    const observer = new QueryObserver(qc, {
      queryKey: ['article', 1],
      queryFn,
    })
    const unsubscribe = observer.subscribe(() => {})
    const msg: WsMessage = {
      type: 'article_deleted',
      data: { id: 1 },
      event_id: 'e10b',
      ts: '2026-01-01T00:00:00Z',
    }
    applyArticleEvent(qc, 1, msg)
    await vi.waitFor(() => {
      expect(observer.getCurrentResult().isError).toBe(true)
    })
    const state = observer.getCurrentResult()
    expect(state.isError).toBe(true)
    // старые данные статьи сохраняются в кеше при ошибке refetch
    expect(qc.getQueryData(['article', 1])).toEqual({ id: 1, title: 'X' })
    // queryFn был вызван повторно (refetch после invalidateQueries)
    expect(queryFn).toHaveBeenCalled()
    // кеш комментариев удалён
    expect(qc.getQueryData(['article-comments', 1])).toBeUndefined()
    unsubscribe()
  })

  it('article_deleted with another id does not touch current article cache', () => {
    const qc = new QueryClient()
    qc.setQueryData(['article', 1], { id: 1, title: 'Current' })
    qc.setQueryData(['article-comments', 1], [{ id: 10, text: 'comment' }])
    const msg: WsMessage = {
      type: 'article_deleted',
      data: { id: 2 },
      event_id: 'e11',
      ts: '2026-01-01T00:00:00Z',
    }
    applyArticleEvent(qc, 1, msg)
    expect(qc.getQueryData(['article', 1])).toEqual({ id: 1, title: 'Current' })
    expect(qc.getQueryData(['article-comments', 1])).toEqual([{ id: 10, text: 'comment' }])
  })

  it('article_deleted without id clears current article cache', () => {
    const qc = new QueryClient()
    qc.setQueryData(['article', 1], { id: 1, title: 'X' })
    qc.setQueryData(['article-comments', 1], [{ id: 10, text: 'comment' }])
    const msg: WsMessage = {
      type: 'article_deleted',
      data: {},
      event_id: 'e12',
      ts: '2026-01-01T00:00:00Z',
    }
    applyArticleEvent(qc, 1, msg)
    expect(qc.getQueryData(['article', 1])).toBeUndefined()
    expect(qc.getQueryData(['article-comments', 1])).toBeUndefined()
  })
})

describe('applyCommentEvent', () => {
  it('comment_updated preserves cached is_liked and updates other fields', () => {
    const qc = new QueryClient()
    qc.setQueryData(['article-comments', 1], [
      { id: 1, text: 'Old', likes_count: 0, is_liked: true, replies: [], depth: 0, created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },
    ])
    const msg: WsMessage = {
      type: 'comment_updated',
      data: { id: 1, text: 'New', likes_count: 5, is_liked: false },
      event_id: 'e10',
      ts: '2026-01-01T00:00:00Z',
    }
    applyCommentEvent(qc, 1, msg)
    const data = qc.getQueryData(['article-comments', 1]) as { id: number; text: string; likes_count: number; is_liked: boolean }[]
    expect(data[0].text).toBe('New')
    expect(data[0].likes_count).toBe(5)
    expect(data[0].is_liked).toBe(true)
  })
})