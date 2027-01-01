import { useEffect, useRef } from 'react'
import { DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { CommentForm } from '@/features/comments/CommentForm'
import { useModalStore } from '@/store/modal'

type ModalProps = Record<string, unknown>

export interface CommentFormModalProps {
  props?: ModalProps
}

function isValidArticleId(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

export function CommentFormModal({ props }: CommentFormModalProps) {
  const pop = useModalStore((state) => state.pop)
  const articleId = props?.articleId as number | undefined
  const parentId = props?.parentId as number | undefined

  const poppedRef = useRef(false)

  useEffect(() => {
    if (!isValidArticleId(articleId)) {
      if (!poppedRef.current) {
        poppedRef.current = true
        pop()
      }
    }
  }, [articleId, pop])

  if (!isValidArticleId(articleId)) return null

  const isReply = !!parentId

  return (
    <>
      <DialogTitle>{isReply ? 'Ответить на комментарий' : 'Комментировать'}</DialogTitle>
      <DialogDescription>
        {isReply
          ? 'Оставьте короткий ответ на комментарий.'
          : 'Оставьте комментарий к статье.'}
      </DialogDescription>
      <CommentForm articleId={articleId} parentId={parentId} onDone={pop} embedded />
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" className="rounded-lg">
            Отмена
          </Button>
        </DialogClose>
      </DialogFooter>
    </>
  )
}