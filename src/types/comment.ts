export type Comment = {
  id: number
  text: string
  article_id: number
  user_id?: number | null
  user?: { id: number; name: string; avatar_url?: string | null } | null
  parent_id?: number | null
  root_id?: number | null
  depth: number
  likes_count: number
  is_liked: boolean
  replies: Comment[]
  created_at: string
  updated_at: string
}
