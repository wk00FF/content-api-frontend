import { useQuery } from '@tanstack/react-query'
import { getArticle, getArticleComments } from '@/api/articles'
import type { Article } from '@/types/article'
import type { Comment } from '@/types/comment'

export function useArticle(id: number, enabled: boolean = true) {
  return useQuery<Article, Error>({
    queryKey: ['article', id],
    queryFn: () => getArticle(id),
    enabled: enabled && Number.isFinite(id),
  })
}

export function useArticleComments(id: number) {
  return useQuery<Comment[], Error>({
    queryKey: ['article-comments', id],
    queryFn: () => getArticleComments(id),
    enabled: Number.isFinite(id),
  })
}
