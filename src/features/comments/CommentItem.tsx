import { Heart } from 'lucide-react'
import type { Comment } from '@/types/comment'

interface CommentItemProps {
  comment: Comment
  depth?: number
}

export function CommentItem({ comment, depth = 0 }: CommentItemProps) {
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
        <Heart size={14} />
        <span>{comment.likes_count}</span>
      </div>
      {hasReplies && (
        <div className="ml-4 border-l pl-4">
          {replies.map((reply) => (
            <CommentItem key={reply.id} comment={reply} depth={depth >= 5 ? 5 : depth + 1} />
          ))}
        </div>
      )}
    </div>
  )
}
