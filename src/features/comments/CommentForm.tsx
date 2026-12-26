import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useAuth } from '@/hooks/useAuth'
import { createComment, replyToComment } from '@/api/comments'
import { getApiErrorMessage } from '@/lib/errors'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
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
        <Link to="/login" className="text-primary font-medium hover:underline">
          Войдите, чтобы комментировать
        </Link>
      </p>
    )
  }

  return (
    <form
      className="space-y-3 rounded-2xl border border-border/50 bg-card/60 p-4 backdrop-blur-sm"
      onSubmit={(e) => {
        e.preventDefault()
        if (!text.trim()) return
        mutation.mutate()
      }}
    >
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Написать комментарий..."
        disabled={mutation.isPending}
        className="min-h-[90px] resize-y rounded-xl border-border/60 bg-background/50"
      />
      <div className="flex justify-end">
        <Button type="submit" size="sm" className="rounded-xl gradient-bg border-0" disabled={mutation.isPending || !text.trim()}>
          <Send className="h-3.5 w-3.5 mr-1" />
          {mutation.isPending ? 'Отправка...' : 'Отправить'}
        </Button>
      </div>
    </form>
  )
}
