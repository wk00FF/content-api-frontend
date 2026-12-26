import { useParams, Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useArticle, useArticleComments } from '@/hooks/useArticle'
import { useWsChannel } from '@/ws/useWs'
import { applyArticleEvent, applyCommentEvent } from '@/ws/handlers'
import type { WsMessage } from '@/ws/types'
import { CommentItem } from '@/features/comments/CommentItem'
import { CommentForm } from '@/features/comments/CommentForm'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { getApiErrorMessage } from '@/lib/errors'
import { countComments } from '@/lib/comments'
import { LikeButton } from '@/features/articles/LikeButton'
import { useArticleLike } from '@/hooks/useLike'
import { ArrowLeft } from 'lucide-react'

export function ArticlePage() {
  const { id } = useParams<{ id: string }>()
  const articleId = id ? Number(id) : NaN

  const { data: article, isLoading: articleLoading, isError: articleError, error: articleErrorData } = useArticle(articleId)
  const { data: comments, isLoading: commentsLoading, isError: commentsError, error: commentsErrorData } = useArticleComments(articleId)
  const { isAuthenticated } = useAuth()
  const articleLike = useArticleLike(articleId)
  const queryClient = useQueryClient()
  const validId = Number.isFinite(articleId)
  useWsChannel(validId ? `/ws/article/${articleId}` : null, (msg: WsMessage) => {
    if (msg.type.startsWith('article_') || (msg.type.startsWith('like_') && (msg.data as { target_type?: string })?.target_type === 'article')) {
      applyArticleEvent(queryClient, articleId, msg)
    } else {
      applyCommentEvent(queryClient, articleId, msg)
    }
  })

  const isLoading = articleLoading || commentsLoading
  const isError = articleError || commentsError
  const error = articleErrorData ?? commentsErrorData

  if (isLoading) {
    return (
      <div className="container-page py-6 space-y-6">
        <Skeleton className="h-9 w-32" />
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </CardContent>
        </Card>
        <div className="space-y-3">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="container-page py-6 text-destructive">
        {getApiErrorMessage(error, 'Ошибка загрузки')}
      </div>
    )
  }

  if (!article) {
    return <div className="container-page py-6 text-destructive">Статья не найдена</div>
  }

  const formattedDate = new Date(article.created_at).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <div className="container-page py-6 space-y-6">
      <Button variant="ghost" asChild>
        <Link to="/">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Назад к ленте
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="text-3xl font-bold">{article.title}</CardTitle>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>{article.user?.name ?? 'Автор неизвестен'}</span>
            <span>•</span>
            <span>{formattedDate}</span>
            {article.category && (
              <>
                <span>•</span>
                <span>{article.category.name}</span>
              </>
            )}
          </div>
          {article.tags?.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {article.tags.map((tag) => (
                <span
                  key={tag.id}
                  className="rounded-full border border-border bg-muted px-2 py-0.5 text-xs"
                >
                  {tag.name}
                </span>
              ))}
            </div>
          )}
        </CardHeader>
        <CardContent>
          {article.content ? (
            <div className="space-y-4 leading-relaxed">
              {article.content.split('\n\n').map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground">Контента нет</p>
          )}
          <div className="mt-4">
            <LikeButton
              likesCount={article.likes_count}
              isLiked={article.is_liked}
              onToggle={() => articleLike.mutate(article.is_liked)}
              disabled={articleLike.isPending}
            />
          </div>
        </CardContent>
      </Card>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">
          Комментарии ({comments ? countComments(comments) : 0})
        </h2>
        {isAuthenticated ? (
          <CommentForm articleId={articleId} />
        ) : (
          <p className="text-sm text-muted-foreground">
            <Link to="/login" className="underline">
              Войдите, чтобы оставить комментарий
            </Link>
          </p>
        )}
        {comments && comments.length > 0 ? (
          <div className="space-y-2">
            {comments.map((comment) => (
              <CommentItem key={comment.id} comment={comment} articleId={articleId} />
            ))}
          </div>
        ) : (
          <div className="py-6 text-center text-muted-foreground">
            Комментариев пока нет
          </div>
        )}
      </section>
    </div>
  )
}
