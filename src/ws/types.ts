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