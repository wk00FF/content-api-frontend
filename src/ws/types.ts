export type WsEventType =
  | 'article_created'
  | 'article_updated'
  | 'article_deleted'
  | 'article_cover_updated'
  | 'article_cover_deleted'
  | 'comment_created'
  | 'comment_updated'
  | 'comment_deleted'
  | 'like_added'
  | 'like_removed'
  | (string & {})

export interface WsMessage<T = unknown> {
  type: string
  data: T
  event_id: string
  ts: string
}

export function isWsMessage(value: unknown): value is WsMessage {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false
  const obj = value as Record<string, unknown>
  if (typeof obj.type !== 'string' || obj.type.trim() === '') return false
  if (obj.data === null || typeof obj.data !== 'object' || Array.isArray(obj.data)) return false
  if (typeof obj.event_id !== 'string' || obj.event_id.trim() === '') return false
  if (typeof obj.ts !== 'string' || obj.ts.trim() === '') return false
  return true
}

export interface ArticleLite {
  id: number
  title?: string
  slug?: string
  [key: string]: unknown
}

export interface CommentLite {
  id: number
  text?: string
  article_id?: number
  user_id?: number | null
  parent_id?: number | null
  root_id?: number | null
  depth?: number
  likes_count?: number
  is_liked?: boolean
  created_at?: string
  updated_at?: string
  [key: string]: unknown
}

export interface LikeEvent {
  target_type: string
  target_id: number
  likes_count: number
  user_id: number
  article_id?: number
}