import type { Article } from "@/types/article"
import { useModalStore } from "@/store/modal"
import { ArticleForm } from "@/features/articles/ArticleForm"
import {
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"

type ModalProps = Record<string, unknown>

export interface ArticleFormModalProps {
  props?: ModalProps
}

export function ArticleFormModal({ props }: ArticleFormModalProps) {
  const pop = useModalStore((state) => state.pop)
  const initial = (props?.initial as Article | null) ?? null

  return (
    <>
      <DialogTitle>{initial ? "Редактировать статью" : "Создать статью"}</DialogTitle>
      <DialogDescription>
        Заполните заголовок и содержимое статьи.
      </DialogDescription>
      <ArticleForm initial={initial} onDone={() => pop()} />
    </>
  )
}
