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
import { getApiErrorMessage } from '@/lib/errors'
import { countComments } from '@/lib/comments'
import { LikeButton } from '@/features/articles/LikeButton'
import { useArticleLike } from '@/hooks/useLike'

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
    return <div className="p-6">Загрузка...</div>
  }

  if (isError) {
    return (
      <div className="p-6 text-destructive">
        Ошибка загрузки: {getApiErrorMessage(error, 'неизвестная ошибка')}
      </div>
    )
  }

  if (!article) {
    return <div className="p-6 text-destructive">Статья не найдена</div>
  }

  const formattedDate = new Date(article.created_at).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <Button asChild>
        <Link to="/">Назад к ленте</Link>
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>{article.title}</CardTitle>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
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
                  className="rounded border border-input bg-muted px-2 py-0.5 text-xs"
                >
                  {tag.name}
                </span>
              ))}
            </div>
          )}
        </CardHeader>
        <CardContent>
          {article.content ? (
            <div className="prose prose-sm max-w-none">
              {article.content.split('\n\n').map((paragraph, idx) => (
                <p key={idx} className="mb-2">
                  {paragraph}
                </p>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground">Контента нет</p>
          )}
        </CardContent>
        <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
          <LikeButton
            likesCount={article.likes_count}
            isLiked={article.is_liked}
            onToggle={() => articleLike.mutate(article.is_liked)}
            disabled={articleLike.isPending}
          />
        </div>
      </Card>

      <section>
        <h2 className="text-lg font-semibold mb-3">
          Комментарии ({comments ? countComments(comments) : 0})
        </h2>
        {isAuthenticated ? (
          <CommentForm articleId={articleId} />
        ) : (
          <p className="text-sm text-muted-foreground mb-3">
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
          <p className="text-muted-foreground">Комментариев нет</p>
        )}
      </section>
    </div>
  )
}
