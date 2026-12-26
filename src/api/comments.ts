import { apiClient } from './client'
import type { Comment } from '@/types/comment'
import type { LikeResponse } from '@/types/pagination'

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

export async function likeComment(commentId: number): Promise<LikeResponse> {
  const { data } = await apiClient.post<LikeResponse>(
    `/comments/${commentId}/like`,
  )
  return data
}

export async function unlikeComment(commentId: number): Promise<LikeResponse> {
  const { data } = await apiClient.delete<LikeResponse>(
    `/comments/${commentId}/like`,
  )
  return data
}