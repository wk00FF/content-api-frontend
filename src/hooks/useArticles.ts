import { useQuery } from '@tanstack/react-query'
import { listArticles } from '@/api/articles'
import type { ArticleListParams } from '@/types/article'

export function useArticles(params: ArticleListParams) {
  return useQuery({
    queryKey: ['articles', params],
    queryFn: () => listArticles(params),
  })
}