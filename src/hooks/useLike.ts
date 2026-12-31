import { useCallback, useEffect, useRef } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useAuth } from '@/hooks/useAuth'
import { likeArticle, unlikeArticle } from '@/api/articles'
import { likeComment, unlikeComment } from '@/api/comments'
import { getAuthGeneration } from '@/lib/authGeneration'
import type { Article } from '@/types/article'
import type { Comment } from '@/types/comment'
import type { Page } from '@/types/pagination'

// Общая очередь на articleId. Модульный уровень => общая для всех экземпляров хука.
export const articleLikeQueues = new Map<number, Promise<void>>()
export const commentLikeQueues = new Map<number, Promise<void>>()

export function enqueueCommentLike(
  commentId: number,
  task: () => Promise<unknown>,
): Promise<unknown> {
  const previous = commentLikeQueues.get(commentId) ?? Promise.resolve()

  const next = previous.then(task)

  const settled = next.then(
    () => undefined,
    () => undefined,
  )

  commentLikeQueues.set(commentId, settled)

  void settled.then(() => {
    if (commentLikeQueues.get(commentId) === settled) {
      commentLikeQueues.delete(commentId)
    }
  })

  return next
}

export function enqueueArticleLike(
  articleId: number,
  task: () => Promise<unknown>,
): Promise<unknown> {
  const previous = articleLikeQueues.get(articleId) ?? Promise.resolve()

  // Ошибка предыдущей задачи не должна ломать цепочку
  const next = previous.then(task)

  // В Map кладём всегда «завершённый» promise, чтобы следующая задача
  // стартовала даже после ошибки предыдущей.
  const settled = next.then(
    () => undefined,
    () => undefined,
  )

  articleLikeQueues.set(articleId, settled)

  // Удаляем запись только если она всё ещё последняя в цепочке.
  void settled.then(() => {
    if (articleLikeQueues.get(articleId) === settled) {
      articleLikeQueues.delete(articleId)
    }
  })

  // Возвращаем исходный next, чтобы вызывающий получил результат/ошибку своей мутации
  return next
}

type LikeVars = { isLiked: boolean; generation: number }

export function useArticleLike(articleId: number, onSuccess?: () => void) {
  const queryClient = useQueryClient()
  const { isAuthenticated } = useAuth()

  const onSuccessRef = useRef(onSuccess)
  useEffect(() => {
    onSuccessRef.current = onSuccess
  }, [onSuccess])

  const mutation = useMutation({
    mutationFn: (vars: LikeVars) => {
      if (vars.generation !== getAuthGeneration()) {
        return Promise.reject(new Error('stale auth generation'))
      }
      return vars.isLiked ? unlikeArticle(articleId) : likeArticle(articleId)
    },

    onMutate: async (vars: LikeVars) => {
      if (vars.generation !== getAuthGeneration()) return
      const isLiked = vars.isLiked
      await queryClient.cancelQueries({ queryKey: ['article', articleId] })
      await queryClient.cancelQueries({ queryKey: ['articles'] })

      if (vars.generation !== getAuthGeneration()) return
      const prevArticle = queryClient.getQueryData<Article>(['article', articleId])
      if (prevArticle) {
        queryClient.setQueryData<Article>(['article', articleId], {
          ...prevArticle,
          is_liked: !isLiked,
          likes_count: isLiked
            ? prevArticle.likes_count - 1
            : prevArticle.likes_count + 1,
        })
      }

      const prevLists = queryClient.getQueriesData<Page<Article>>({
        queryKey: ['articles'],
      })
      queryClient.setQueriesData<Page<Article>>(
        { queryKey: ['articles'] },
        (old: Page<Article> | undefined) => {
          if (!old) return old
          return {
            ...old,
            items: old.items.map((a: Article) =>
              a.id === articleId
                ? {
                    ...a,
                    is_liked: !isLiked,
                    likes_count: isLiked ? a.likes_count - 1 : a.likes_count + 1,
                  }
                : a,
            ),
          }
        },
      )

      return { prevArticle, prevLists }
    },

    onError: (_err, vars, ctx) => {
      if (vars.generation !== getAuthGeneration()) return
      if (ctx?.prevArticle) {
        queryClient.setQueryData(['article', articleId], ctx.prevArticle)
      }
      if (ctx?.prevLists) {
        for (const [key, data] of ctx.prevLists) {
          queryClient.setQueryData(key, data)
        }
      }
      toast.error('Не удалось обновить лайк')
    },

    onSuccess: (_data, vars) => {
      if (vars.generation !== getAuthGeneration()) return
      onSuccessRef.current?.()
    },

    onSettled: async (_data, _error, vars) => {
      if (vars.generation !== getAuthGeneration()) return
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['article', articleId] }),
        queryClient.invalidateQueries({ queryKey: ['articles'] }),
      ])
    },
  })

  // Общая точка входа: проверка авторизации ДО постановки в очередь.
  const run = useCallback(
    (isLiked: boolean): Promise<unknown> => {
      if (!isAuthenticated) {
        toast.error('Войдите, чтобы лайкнуть')
        return Promise.reject(new Error('not authenticated'))
      }
      const generation = getAuthGeneration()
      return enqueueArticleLike(articleId, () => {
        if (generation !== getAuthGeneration()) {
          return Promise.reject(new Error('stale auth generation'))
        }
        return mutation.mutateAsync({ isLiked, generation })
      })
    },
    [articleId, isAuthenticated, mutation],
  )

  // mutate: void-контракт, ошибки не всплывают как unhandled rejection.
  const mutate = useCallback(
    (isLiked: boolean) => {
      void run(isLiked).catch(() => undefined)
    },
    [run],
  )

  // mutateAsync: возвращает результат/ошибку своей мутации.
  const mutateAsync = useCallback(
    (isLiked: boolean) => run(isLiked),
    [run],
  )

  return {
    ...mutation,
    mutate,
    mutateAsync,
  }
}

export function useCommentLike(articleId: number, commentId: number) {
  const queryClient = useQueryClient()
  const { isAuthenticated } = useAuth()

  const mutation = useMutation({
    mutationFn: (vars: LikeVars) => {
      if (vars.generation !== getAuthGeneration()) {
        return Promise.reject(new Error('stale auth generation'))
      }
      return vars.isLiked ? unlikeComment(commentId) : likeComment(commentId)
    },

    onMutate: async (vars: LikeVars) => {
      if (vars.generation !== getAuthGeneration()) return
      const isLiked = vars.isLiked
      await queryClient.cancelQueries({ queryKey: ['article-comments', articleId] })

      if (vars.generation !== getAuthGeneration()) return
      const prev = queryClient.getQueryData<Comment[]>(['article-comments', articleId])
      if (prev) {
        const update = (comments: Comment[]): Comment[] =>
          comments.map((c) => {
            if (c.id === commentId) {
              return {
                ...c,
                is_liked: !isLiked,
                likes_count: isLiked ? c.likes_count - 1 : c.likes_count + 1,
              }
            }
            if (c.replies?.length) {
              return { ...c, replies: update(c.replies) }
            }
            return c
          })
        queryClient.setQueryData<Comment[]>(['article-comments', articleId], update(prev))
      }
      return { prev }
    },

    onError: (_err, vars, ctx) => {
      if (vars.generation !== getAuthGeneration()) return
      if (ctx?.prev) {
        queryClient.setQueryData(['article-comments', articleId], ctx.prev)
      }
      toast.error('Не удалось обновить лайк')
    },

    onSettled: (_data, _error, vars) => {
      if (vars.generation !== getAuthGeneration()) return
      queryClient.invalidateQueries({ queryKey: ['article-comments', articleId] })
    },
  })

  // Проверка авторизации ДО постановки в очередь — неавторизованный
  // пользователь не запускает onMutate и не получает временное изменение кеша.
  const run = useCallback(
    (isLiked: boolean): Promise<unknown> => {
      if (!isAuthenticated) {
        toast.error('Войдите, чтобы лайкнуть')
        return Promise.reject(new Error('not authenticated'))
      }
      const generation = getAuthGeneration()
      return enqueueCommentLike(commentId, () => {
        if (generation !== getAuthGeneration()) {
          return Promise.reject(new Error('stale auth generation'))
        }
        return mutation.mutateAsync({ isLiked, generation })
      })
    },
    [commentId, isAuthenticated, mutation],
  )

  // mutate: void-контракт, ошибки не всплывают как unhandled rejection.
  const mutate = useCallback(
    (isLiked: boolean) => {
      void run(isLiked).catch(() => undefined)
    },
    [run],
  )

  // mutateAsync: возвращает результат/ошибку своей мутации.
  const mutateAsync = useCallback(
    (isLiked: boolean) => run(isLiked),
    [run],
  )

  return {
    ...mutation,
    mutate,
    mutateAsync,
  }
}