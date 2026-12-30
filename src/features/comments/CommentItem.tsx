import { useAuth } from '@/hooks/useAuth'
import { useModalStore } from '@/store/modal'
import { LikeButton } from '@/features/articles/LikeButton'
import { useCommentLike } from '@/hooks/useLike'
import type { Comment } from '@/types/comment'
import { UserAvatar } from '@/components/ui/user-avatar'
import { Button } from '@/components/ui/button'
import { Reply, Calendar } from 'lucide-react'

interface CommentItemProps {
  comment: Comment
  depth?: number
  articleId?: number
}

export function CommentItem({ comment, depth = 0, articleId }: CommentItemProps) {
  const { isAuthenticated } = useAuth()
  const resolvedArticleId = articleId ?? comment.article_id
  const like = useCommentLike(resolvedArticleId, comment.id)

  const formattedDate = new Date(comment.created_at).toLocaleString('ru-RU', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

  const replies = comment.replies ?? []
  const hasReplies = replies.length > 0

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4">
        <UserAvatar
          user={comment.user ? { username: comment.user.name, avatar_url: comment.user.avatar_url } : { username: '' }}
          size="sm"
          className="shrink-0 ring-1 ring-border"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-sm">
              {comment.user?.name ?? (comment.user_id ? `Пользователь #${comment.user_id}` : 'Аноним')}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Calendar className="h-3 w-3" />
              {formattedDate}
            </span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-foreground/90">{comment.text}</p>
          <div className="mt-3 flex items-center gap-2">
            <LikeButton
              likesCount={comment.likes_count}
              isLiked={comment.is_liked}
              onToggle={() => like.mutate(comment.is_liked)}
              disabled={like.isPending}
            />
            {isAuthenticated && (
              <Button
                variant="ghost"
                size="sm"
                className="rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                onClick={() =>
                  useModalStore.getState().push('commentForm', {
                    articleId: resolvedArticleId,
                    parentId: comment.id,
                  })
                }
              >
                <Reply className="h-3.5 w-3.5 mr-1" />
                Ответить
              </Button>
            )}
          </div>
        </div>
      </div>
      {hasReplies && (
        <div className={depth >= 5 ? 'space-y-3 border-l-2 border-border pl-2' : 'ml-4 sm:ml-8 border-l-2 border-border pl-4 space-y-3'}>
          {replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              depth={depth >= 5 ? 5 : depth + 1}
              articleId={articleId ?? comment.article_id}
            />
          ))}
        </div>
      )}
    </div>
  )
}
