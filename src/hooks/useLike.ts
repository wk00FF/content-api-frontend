import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useAuth } from '@/hooks/useAuth'
import { likeArticle, unlikeArticle } from '@/api/articles'
import { likeComment, unlikeComment } from '@/api/comments'
import type { Article } from '@/types/article'
import type { Comment } from '@/types/comment'
import type { Page } from '@/types/pagination'

export function useArticleLike(articleId: number, onSuccess?: () => void) {
  const queryClient = useQueryClient()
  const { isAuthenticated } = useAuth()

  return useMutation({
    mutationFn: async (isLiked: boolean) => {
      if (!isAuthenticated) {
        toast.error('Войдите, чтобы лайкнуть')
        throw new Error('not authenticated')
      }
      return isLiked ? unlikeArticle(articleId) : likeArticle(articleId)
    },
    onMutate: async (isLiked: boolean) => {
      await queryClient.cancelQueries({ queryKey: ['article', articleId] })
      await queryClient.cancelQueries({ queryKey: ['articles'] })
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
    onError: (_err, _vars, ctx) => {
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
    onSuccess: () => {
      onSuccess?.()
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['article', articleId] })
      queryClient.invalidateQueries({ queryKey: ['articles'] })
    },
  })
}

export function useCommentLike(articleId: number, commentId: number) {
  const queryClient = useQueryClient()
  const { isAuthenticated } = useAuth()

  return useMutation({
    mutationFn: async (isLiked: boolean) => {
      if (!isAuthenticated) {
        toast.error('Войдите, чтобы лайкнуть')
        throw new Error('not authenticated')
      }
      return isLiked ? unlikeComment(commentId) : likeComment(commentId)
    },
    onMutate: async (isLiked: boolean) => {
      await queryClient.cancelQueries({ queryKey: ['article-comments', articleId] })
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
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) {
        queryClient.setQueryData(['article-comments', articleId], ctx.prev)
      }
      toast.error('Не удалось обновить лайк')
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['article-comments', articleId] })
    },
  })
}