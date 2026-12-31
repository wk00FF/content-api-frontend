import { describe, it, expect, vi } from 'vitest'
import { QueryClient } from '@tanstack/react-query'
import { applyArticleListEvent } from './handlers'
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
})