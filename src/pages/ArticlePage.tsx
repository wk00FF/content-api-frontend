import { Link, useParams, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useArticle, useArticleComments } from '@/hooks/useArticle'
import { useWsChannel } from '@/ws/useWs'
import { applyArticleEvent, applyCommentEvent } from '@/ws/handlers'
import type { WsMessage } from '@/ws/types'
import { CommentItem } from '@/features/comments/CommentItem'
import { useAuth } from '@/hooks/useAuth'
import { useModalStore } from '@/store/modal'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { getApiErrorMessage } from '@/lib/errors'
import { countComments } from '@/lib/comments'
import { resolveMediaUrl } from '@/lib/media'
import { sanitizeArticleHtml } from '@/lib/sanitize'
import { LikeButton } from '@/features/articles/LikeButton'
import { useArticleLike } from '@/hooks/useLike'
import { useDeleteArticle } from '@/hooks/useArticleMutations'
import { ArrowLeft, MessageCircle, AlertCircle, FileX, Calendar, Tag } from 'lucide-react'
import { UserAvatar } from '@/components/ui/user-avatar'

export function ArticlePage() {
  const { id } = useParams<{ id: string }>()
  const articleId = id ? Number(id) : NaN

  const { data: article, isLoading: articleLoading, isError: articleError, error: articleErrorData } = useArticle(articleId)
  const { data: comments, isLoading: commentsLoading, isError: commentsError, error: commentsErrorData } = useArticleComments(articleId)
  const { isAuthenticated, user } = useAuth()
  const articleLike = useArticleLike(articleId)
  const deleteArticle = useDeleteArticle(articleId)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const validId = Number.isFinite(articleId)
  useWsChannel(validId ? `/ws/article/${articleId}` : null, (msg: WsMessage) => {
    if (msg.type.startsWith('article_') || (msg.type.startsWith('like_') && (msg.data as { target_type?: string })?.target_type === 'article')) {
      applyArticleEvent(queryClient, articleId, msg)
    } else {
      applyCommentEvent(queryClient, articleId, msg)
    }
  })

  const isLoading = articleLoading

  if (isLoading) {
    return (
      <div className="container-page py-8 space-y-8 animate-fade-in">
        <Skeleton className="h-9 w-32 rounded-xl" />
        <div className="space-y-3">
          <Skeleton className="h-6 w-24 rounded-full" />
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

  if (articleError) {
    return (
      <div className="container-page py-8 flex flex-col items-center justify-center text-center">
        <AlertCircle className="h-12 w-12 text-destructive mb-4" />
        <p className="text-destructive">{getApiErrorMessage(articleErrorData, 'Ошибка загрузки')}</p>
      </div>
    )
  }

  if (!article) {
    return (
      <div className="container-page py-8 flex flex-col items-center justify-center text-center">
        <FileX className="h-12 w-12 text-muted-foreground mb-4" />
        <p className="text-muted-foreground">Статья не найдена</p>
      </div>
    )
  }

  const formattedDate = new Date(article.created_at).toLocaleString('ru-RU', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <div className="container-page py-8 space-y-8 animate-fade-in">
      <Button variant="ghost" size="sm" asChild className="rounded-lg text-muted-foreground hover:text-foreground">
        <Link to="/">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Назад к ленте
        </Link>
      </Button>

      <article className="space-y-6">
        {article.cover_url && (
          <img
            src={resolveMediaUrl(article.cover_url) ?? undefined}
            alt={article.title}
            className="w-full max-h-[400px] object-cover rounded-2xl"
            loading="lazy"
          />
        )}
        <div className="space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            {article.category && (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground">
                <Tag className="h-3 w-3" />
                {article.category.name}
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Calendar className="h-3 w-3" />
              {formattedDate}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
            {article.title}
          </h1>
          <div className="flex items-center gap-3">
            <UserAvatar
          	user={article.user ? { username: article.user.name, avatar_url: article.user.avatar_url } : { username: '' }}
          	size="lg"
            />
            <div>
          	<p className="font-medium text-sm">{article.user?.name ?? 'Автор неизвестен'}</p>
          	<p className="text-xs text-muted-foreground">Автор</p>
            </div>
          </div>
          {(article.user?.id === user?.id || user?.is_superuser) && (
            <div className="flex items-center gap-2 mt-3">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  useModalStore.getState().push('articleForm', {
                    initial: article,
                  })
                }
                className="rounded-lg"
              >
                Редактировать
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  useModalStore.getState().push('confirmDelete', {
                    title: 'Удалить статью?',
                    description:
                      'После удаления статью нельзя будет восстановить.',
                    onConfirm: () =>
                      deleteArticle.mutateAsync(undefined).then(() => {
                        navigate('/')
                      }),
                    confirmLabel: 'Удалить',
                  })
                }}
                disabled={deleteArticle.isPending}
                className={`rounded-lg ${deleteArticle.isPending ? 'opacity-50' : ''}`}
              >
                {deleteArticle.isPending ? 'Удаление...' : 'Удалить'}
              </Button>
            </div>
          )}
        </div>

        {article.content ? (
          <div
            className="bn-root bn-container bn-shadcn text-base sm:text-lg leading-relaxed"
            data-color-scheme="light"
          >
            <div
              className="ProseMirror bn-editor bn-default-styles"
              dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(article.content) }}
            />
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
                #{tag.name}
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4">
          <LikeButton
            likesCount={article.likes_count}
            isLiked={article.is_liked}
            onToggle={() => articleLike.mutate(article.is_liked)}
            disabled={articleLike.isPending}
          />
          <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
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
          <Button
            size="sm"
            className="rounded-lg"
            onClick={() => useModalStore.getState().push('commentForm', { articleId })}
          >
            <MessageCircle className="h-4 w-4 mr-1" />
            Комментировать
          </Button>
        ) : (
          <div className="rounded-2xl bg-muted/50 p-6 text-center border border-border">
            <p className="text-sm text-muted-foreground mb-3">Войдите, чтобы оставить комментарий</p>
            <Button size="sm" className="rounded-lg" onClick={() => useModalStore.getState().push('login')}>
              Войти
            </Button>
          </div>
        )}
        {commentsError ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <AlertCircle className="h-10 w-10 text-destructive mb-3" />
            <p className="text-sm text-destructive">
              {getApiErrorMessage(commentsErrorData, 'Не удалось загрузить комментарии')}
            </p>
          </div>
        ) : commentsLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
        ) : comments && comments.length > 0 ? (
          <div className="space-y-3">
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