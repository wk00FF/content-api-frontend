import type { Comment } from '@/types/comment'

export function countComments(comments: Comment[]): number {
  return comments.reduce((acc, c) => acc + 1 + countComments(c.replies ?? []), 0)
}
