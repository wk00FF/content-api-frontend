import { describe, it, expect } from 'vitest'
import { countComments } from './comments'
import type { Comment } from '@/types/comment'

function makeComment(replies: Comment[] = []): Comment {
  return {
    id: 1,
    text: 't',
    article_id: 1,
    depth: 0,
    likes_count: 0,
    is_liked: false,
    replies,
    created_at: '',
    updated_at: '',
  }
}

describe('countComments', () => {
  it('returns 0 for empty array', () => {
    expect(countComments([])).toBe(0)
  })

  it('counts roots without replies', () => {
    expect(countComments([makeComment(), makeComment()])).toBe(2)
  })

  it('counts nested replies recursively', () => {
    const nested = makeComment([makeComment([makeComment()])])
    expect(countComments([nested])).toBe(3)
  })
})
