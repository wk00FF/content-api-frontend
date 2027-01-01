import { useState, useRef } from 'react'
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
  embedded?: boolean
}

export function CommentForm({ articleId, parentId, onDone, embedded = false }: CommentFormProps) {
  const { isAuthenticated } = useAuth()
  const queryClient = useQueryClient()
  const [text, setText] = useState('')
  const lockRef = useRef(false)

  const mutation = useMutation({
    mutationFn: () =>
      parentId
        ? replyToComment(parentId, { text })
        : createComment({ text, article_id: articleId }),
    onSuccess: () => {
      lockRef.current = false
      setText('')
      toast.success('Комментарий добавлен')
      queryClient.invalidateQueries({ queryKey: ['article-comments', articleId] })
      onDone?.()
    },
    onError: (error) => {
      lockRef.current = false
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
      className={`space-y-3${embedded ? '' : ' rounded-2xl border border-border bg-card p-4'}`}
      onSubmit={(e) => {
        e.preventDefault()
        if (lockRef.current) return
        if (!text.trim()) return
        lockRef.current = true
        mutation.mutate()
      }}
    >
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Написать комментарий..."
        disabled={mutation.isPending}
        className="min-h-[90px] resize-y"
      />
      <div className="flex justify-end">
        <Button type="submit" size="sm" className="rounded-lg" disabled={mutation.isPending || !text.trim()}>
          <Send className="h-3.5 w-3.5 mr-1" />
          {mutation.isPending ? 'Отправка...' : 'Отправить'}
        </Button>
      </div>
    </form>
  )
}
