import { describe, it, expect, vi } from 'vitest'
import { QueryClient } from '@tanstack/react-query'
import { applyArticleListEvent, applyArticleEvent } from './handlers'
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
})