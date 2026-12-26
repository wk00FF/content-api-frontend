import { useQuery } from '@tanstack/react-query'
import { listCategories } from '@/api/articles'

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => listCategories(),
  })
}
