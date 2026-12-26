import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { LikeButton } from '@/features/articles/LikeButton'
import { useCommentLike } from '@/hooks/useLike'
import type { Comment } from '@/types/comment'
import { CommentForm } from './CommentForm'

interface CommentItemProps {
  comment: Comment
  depth?: number
  articleId?: number
}

export function CommentItem({ comment, depth = 0, articleId }: CommentItemProps) {
  const { isAuthenticated } = useAuth()
  const [replyOpen, setReplyOpen] = useState(false)
  const resolvedArticleId = articleId ?? comment.article_id
  const like = useCommentLike(resolvedArticleId, comment.id)

  const formattedDate = new Date(comment.created_at).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  const replies = comment.replies ?? []
  const hasReplies = replies.length > 0

  return (
    <div className="border-b border-input pb-4 last:border-b-0">
      <div className="flex items-start gap-2">
        <span className="text-xs text-muted-foreground">
          {comment.user?.name ?? (comment.user_id ? `Пользователь #${comment.user_id}` : 'Аноним')}
        </span>
        <span className="ml-auto text-xs text-muted-foreground">
          {formattedDate}
        </span>
      </div>
      <p className="mt-1 text-sm">{comment.text}</p>
      <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
        <LikeButton
          likesCount={comment.likes_count}
          isLiked={comment.is_liked}
          onToggle={() => like.mutate(comment.is_liked)}
          disabled={like.isPending}
        />
        {isAuthenticated && (
          <button
            type="button"
            className="ml-2 underline"
            onClick={() => setReplyOpen((v) => !v)}
          >
            Ответить
          </button>
        )}
      </div>
      {replyOpen && (
        <div className="mt-2">
          <CommentForm
            articleId={articleId ?? comment.article_id}
            parentId={comment.id}
            onDone={() => setReplyOpen(false)}
          />
        </div>
      )}
      {hasReplies && (
        <div className="ml-4 border-l pl-4">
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
