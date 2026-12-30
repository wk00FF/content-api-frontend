import { describe, it, expect } from 'vitest'
import { getApiErrorMessage } from './errors'

describe('getApiErrorMessage', () => {
  it('returns detail string from response', () => {
    const err = { response: { data: { detail: 'boom' } } }
    expect(getApiErrorMessage(err, 'fallback')).toBe('boom')
  })

  it('returns fallback when no detail', () => {
    expect(getApiErrorMessage({}, 'fallback')).toBe('fallback')
    expect(getApiErrorMessage('not object', 'fallback')).toBe('fallback')
    expect(getApiErrorMessage(null, 'fallback')).toBe('fallback')
  })
})
