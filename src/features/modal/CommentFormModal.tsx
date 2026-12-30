import { DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { CommentForm } from '@/features/comments/CommentForm'
import { useModalStore } from '@/store/modal'

type ModalProps = Record<string, unknown>

export interface CommentFormModalProps {
  props?: ModalProps
}

export function CommentFormModal({ props }: CommentFormModalProps) {
  const pop = useModalStore((state) => state.pop)
  const articleId = props?.articleId as number | undefined
  const parentId = props?.parentId as number | undefined

  if (!articleId) return null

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