import { useState } from "react"
import { useModalStore } from "@/store/modal"
import {
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

type ModalProps = Record<string, unknown>

export interface ConfirmDeleteModalProps {
  props?: ModalProps
}

export function ConfirmDeleteModal({ props }: ConfirmDeleteModalProps) {
  const pop = useModalStore((state) => state.pop)
  const [pending, setPending] = useState(false)

  const title = (props?.title as string | undefined) ?? "Удалить?"
  const description = props?.description as string | undefined
  const confirmLabel = (props?.confirmLabel as string | undefined) ?? "Удалить"
  const onConfirm = props?.onConfirm as (() => void | Promise<void>) | undefined

  const handleConfirm = async () => {
    setPending(true)
    try {
      if (!onConfirm) return
      await onConfirm()
      pop()
    } catch {
      // onConfirm (например, мутация) сам информирует об ошибке через toast/onError
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <DialogTitle>{title}</DialogTitle>
      {description && <DialogDescription>{description}</DialogDescription>}
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline">
            Отмена
          </Button>
        </DialogClose>
        <Button
          type="button"
          variant="destructive"
          onClick={handleConfirm}
          disabled={pending}
        >
          {pending ? "Удаление..." : confirmLabel}
        </Button>
      </DialogFooter>
    </>
  )
}
