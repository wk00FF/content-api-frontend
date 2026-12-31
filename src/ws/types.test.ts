import { describe, it, expect } from 'vitest'
import { isWsMessage } from './types'

describe('isWsMessage', () => {
  it('valid message', () => {
    expect(
      isWsMessage({
        type: 'article_created',
        data: { id: 1 },
        event_id: 'e1',
        ts: '2026-01-01T00:00:00Z',
      }),
    ).toBe(true)
  })

  it('null and array', () => {
    expect(isWsMessage(null)).toBe(false)
    expect(isWsMessage([])).toBe(false)
  })

  it('missing or empty type', () => {
    expect(isWsMessage({ data: {}, event_id: 'e', ts: 't' })).toBe(false)
    expect(isWsMessage({ type: '', data: {}, event_id: 'e', ts: 't' })).toBe(false)
    expect(isWsMessage({ type: '   ', data: {}, event_id: 'e', ts: 't' })).toBe(false)
  })

  it('missing or empty event_id', () => {
    expect(isWsMessage({ type: 't', data: {}, ts: 't' })).toBe(false)
    expect(isWsMessage({ type: 't', data: {}, event_id: '', ts: 't' })).toBe(false)
  })

  it('invalid data', () => {
    expect(isWsMessage({ type: 't', data: null, event_id: 'e', ts: 't' })).toBe(false)
    expect(isWsMessage({ type: 't', data: [], event_id: 'e', ts: 't' })).toBe(false)
    expect(isWsMessage({ type: 't', data: 'str', event_id: 'e', ts: 't' })).toBe(false)
    expect(isWsMessage({ type: 't', event_id: 'e', ts: 't' })).toBe(false)
  })

  it('missing or empty ts', () => {
    expect(isWsMessage({ type: 't', data: {}, event_id: 'e' })).toBe(false)
    expect(isWsMessage({ type: 't', data: {}, event_id: 'e', ts: '' })).toBe(false)
  })
})
