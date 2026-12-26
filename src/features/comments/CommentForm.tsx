import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useAuth } from '@/hooks/useAuth'
import { createComment, replyToComment } from '@/api/comments'
import { getApiErrorMessage } from '@/lib/errors'
import { Button } from '@/components/ui/button'
import { Send } from 'lucide-react'

interface CommentFormProps {
  articleId: number
  parentId?: number
  onDone?: () => void
}

export function CommentForm({ articleId, parentId, onDone }: CommentFormProps) {
  const { isAuthenticated } = useAuth()
  const queryClient = useQueryClient()
  const [text, setText] = useState('')

  const mutation = useMutation({
    mutationFn: () =>
      parentId
        ? replyToComment(parentId, { text })
        : createComment({ text, article_id: articleId }),
    onSuccess: () => {
      setText('')
      toast.success('Комментарий добавлен')
      queryClient.invalidateQueries({ queryKey: ['article-comments', articleId] })
      onDone?.()
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Ошибка отправки комментария'))
    },
  })

  if (!isAuthenticated) {
    return (
      <p className="text-sm text-muted-foreground">
        <Link to="/login" className="text-primary hover:underline">
          Войдите, чтобы комментировать
        </Link>
      </p>
    )
  }

  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (!text.trim()) return
        mutation.mutate()
      }}
    >
      <textarea
        value={text}
        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setText(e.target.value)}
        placeholder="Написать комментарий..."
        disabled={mutation.isPending}
        className="w-full min-h-[80px] resize-y rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      />
      <Button type="submit" size="sm" disabled={mutation.isPending || !text.trim()}>
        <Send className="h-3.5 w-3.5 mr-1" />
        {mutation.isPending ? 'Отправка...' : 'Отправить'}
      </Button>
    </form>
  )
}
