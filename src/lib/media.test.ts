import { describe, it, expect } from 'vitest'
import { resolveMediaUrl } from './media'

describe('resolveMediaUrl', () => {
  it('returns null for null/undefined', () => {
    expect(resolveMediaUrl(null)).toBeNull()
    expect(resolveMediaUrl(undefined)).toBeNull()
  })

  it('returns null for empty string', () => {
    expect(resolveMediaUrl('')).toBeNull()
  })

  it('resolves relative path against API base', () => {
    expect(resolveMediaUrl('/uploads/x.jpg')).toBe('http://localhost:8000/uploads/x.jpg')
  })

  it('returns absolute url as is', () => {
    expect(resolveMediaUrl('https://example.com/img.png')).toBe('https://example.com/img.png')
  })
})
