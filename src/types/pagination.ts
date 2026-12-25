export type Page<T> = {
  items: T[]
  total: number
  limit: number
  offset: number
}

export type LikeResponse = {
  likes_count: number
  is_liked: boolean
}
