import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { createArticle, deleteArticle, deleteCover, updateArticle } from '@/api/articles'
import { getApiErrorMessage } from '@/lib/errors'
import { getAuthGeneration } from '@/lib/authGeneration'
import type { ArticleCreate } from '@/types/article'

export function useCreateArticle() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: ArticleCreate) => createArticle(payload),
    onMutate: () => ({ generation: getAuthGeneration() }),
    onSuccess: (_data, _vars, ctx) => {
      if (ctx?.generation !== getAuthGeneration()) return
      toast.success('Статья создана')
      queryClient.invalidateQueries({ queryKey: ['articles'] })
    },
    onError: (error, _vars, ctx) => {
      if (ctx?.generation !== getAuthGeneration()) return
      toast.error(getApiErrorMessage(error, 'Не удалось создать статью'))
    },
  })
}

export function useUpdateArticle(id: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: ArticleCreate) => updateArticle(id, payload),
    onMutate: () => ({ generation: getAuthGeneration() }),
    onSuccess: (_data, _vars, ctx) => {
      if (ctx?.generation !== getAuthGeneration()) return
      toast.success('Статья обновлена')
      queryClient.invalidateQueries({ queryKey: ['article', id] })
      queryClient.invalidateQueries({ queryKey: ['articles'] })
    },
    onError: (error, _vars, ctx) => {
      if (ctx?.generation !== getAuthGeneration()) return
      toast.error(getApiErrorMessage(error, 'Не удалось обновить статью'))
    },
  })
}

export function useDeleteArticle(id: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => deleteArticle(id),
    onMutate: () => ({ generation: getAuthGeneration() }),
    onSuccess: (_data, _vars, ctx) => {
      if (ctx?.generation !== getAuthGeneration()) return
      toast.success('Статья удалена')
      queryClient.removeQueries({
        queryKey: ['article', id],
        exact: true,
      })
      queryClient.removeQueries({
        queryKey: ['article-comments', id],
        exact: true,
      })
      queryClient.invalidateQueries({ queryKey: ['articles'] })
    },
    onError: (error, _vars, ctx) => {
      if (ctx?.generation !== getAuthGeneration()) return
      toast.error(getApiErrorMessage(error, 'Не удалось удалить статью'))
    },
  })
}

export function useDeleteCover(id: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => deleteCover(id),
    onMutate: () => ({ generation: getAuthGeneration() }),
    onSuccess: (_data, _vars, ctx) => {
      if (ctx?.generation !== getAuthGeneration()) return
      toast.success('Обложка удалена')
      queryClient.invalidateQueries({ queryKey: ['article', id] })
      queryClient.invalidateQueries({ queryKey: ['articles'] })
    },
    onError: (error, _vars, ctx) => {
      if (ctx?.generation !== getAuthGeneration()) return
      toast.error(getApiErrorMessage(error, 'Не удалось удалить обложку'))
    },
  })
}
