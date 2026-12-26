import { apiClient } from './client'
import type { Comment } from '@/types/comment'

export async function createComment(payload: {
  text: string
  article_id: number
}): Promise<Comment> {
  const { data } = await apiClient.post<Comment>('/comments/', payload)
  return data
}

export async function replyToComment(
  commentId: number,
  payload: { text: string },
): Promise<Comment> {
  const { data } = await apiClient.post<Comment>(
    `/comments/${commentId}/reply`,
    payload,
  )
  return data
}