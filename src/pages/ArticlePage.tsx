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
import { Skeleton } from '@/components/ui/skeleton'
import { getApiErrorMessage } from '@/lib/errors'
import { countComments } from '@/lib/comments'
import { LikeButton } from '@/features/articles/LikeButton'
import { useArticleLike } from '@/hooks/useLike'
import { ArrowLeft, MessageCircle, AlertCircle, FileX } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'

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
      <div className="mx-auto max-w-3xl px-4 py-8 space-y-8">
        <Skeleton className="h-9 w-32" />
        <div className="space-y-3">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 flex flex-col items-center justify-center text-center">
        <AlertCircle className="h-12 w-12 text-destructive mb-4" />
        <p className="text-destructive">{getApiErrorMessage(error, 'Ошибка загрузки')}</p>
      </div>
    )
  }

  if (!article) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 flex flex-col items-center justify-center text-center">
        <FileX className="h-12 w-12 text-muted-foreground mb-4" />
        <p className="text-muted-foreground">Статья не найдена</p>
      </div>
    )
  }

  const formattedDate = new Date(article.created_at).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-8">
      <Button variant="ghost" size="sm" asChild className="text-muted-foreground hover:text-foreground">
        <Link to="/">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Назад к ленте
        </Link>
      </Button>

      <article className="space-y-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            {article.category && (
              <span className="rounded-full bg-accent px-2 py-0.5 text-xs text-accent-foreground">
                {article.category.name}
              </span>
            )}
            <span className="text-xs text-muted-foreground">{formattedDate}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
            {article.title}
          </h1>
          <div className="flex items-center gap-2">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-primary/10 text-primary text-xs">
                {article.user?.name?.[0] ?? '?'}
              </AvatarFallback>
            </Avatar>
            <span className="font-medium text-sm">{article.user?.name ?? 'Автор неизвестен'}</span>
          </div>
        </div>

        {article.content ? (
          <div className="text-base sm:text-lg leading-relaxed space-y-4">
            {article.content.split('\n\n').map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground">Контента нет</p>
        )}

        {article.tags && article.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {article.tags.map((tag) => (
              <span
                key={tag.id}
                className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground"
              >
                {tag.name}
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center gap-3 border-t border-border pt-4 mt-6">
          <LikeButton
            likesCount={article.likes_count}
            isLiked={article.is_liked}
            onToggle={() => articleLike.mutate(article.is_liked)}
            disabled={articleLike.isPending}
          />
          <span className="flex items-center gap-1 text-sm text-muted-foreground">
            <MessageCircle className="h-4 w-4" />
            {comments ? countComments(comments) : 0}
          </span>
        </div>
      </article>

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold">
            Комментарии ({comments ? countComments(comments) : 0})
          </h2>
          <p className="text-sm text-muted-foreground">Обсуждение статьи</p>
        </div>
        {isAuthenticated ? (
          <CommentForm articleId={articleId} />
        ) : (
          <div className="rounded-lg bg-muted/50 p-4 text-center">
            <p className="text-sm text-muted-foreground mb-2">Войдите, чтобы оставить комментарий</p>
            <Button asChild size="sm">
              <Link to="/login">Войти</Link>
            </Button>
          </div>
        )}
        {comments && comments.length > 0 ? (
          <div className="space-y-4">
            {comments.map((comment) => (
              <CommentItem key={comment.id} comment={comment} articleId={articleId} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <MessageCircle className="h-10 w-10 text-muted-foreground mb-3" />
            <p className="text-sm text-muted-foreground">Комментариев пока нет</p>
          </div>
        )}
      </section>
    </div>
  )
}
