import type { User } from '@/types'
import type { Comment } from '@/types/comment'

export type Category = {
  id: number
  name: string
  slug: string
  created_at: string
}

export type Tag = {
  id: number
  name: string
  slug: string
  created_at: string
}

export type Article = {
  id: number
  title: string
  slug: string
  content?: string | null
  category?: Category | null
  user?: User | null
  tags: Tag[]
  comments: Comment[]
  likes_count: number
  is_liked: boolean
  cover_url?: string | null
  created_at: string
  updated_at: string
}

export type ArticleCreate = {
  title: string
  content?: string
  category_id?: number
  tag_ids?: number[]
  cover_url?: string | null
}

export type ArticleListParams = {
  limit?: number
  offset?: number
  category_id?: number
  user_id?: number
  tag_id?: number
  search?: string
  sort_by?: 'created_at' | 'updated_at' | 'title'
  order?: 'asc' | 'desc'
}
