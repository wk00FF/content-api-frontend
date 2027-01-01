import { useRef, useState } from 'react'
import { useCategoriesAdmin } from '@/hooks/useAdmin'
import { DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useModalStore } from '@/store/modal'
import type { Category } from '@/types/article'

type ModalProps = Record<string, unknown>

export interface CategoryFormModalProps {
  props?: ModalProps
}

export function CategoryFormModal({ props }: CategoryFormModalProps) {
  const [name, setName] = useState((props?.initial as Category | null | undefined)?.name ?? '')
  const [error, setError] = useState('')
  const pop = useModalStore((state) => state.pop)
  const { create, update } = useCategoriesAdmin()
  const submitLock = useRef(false)

  const initial = (props?.initial as Category | null | undefined) ?? null
  const isEdit = !!initial
  const isPending = isEdit ? update.isPending : create.isPending

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (submitLock.current) return
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Название не может быть пустым')
      return
    }
    setError('')

    submitLock.current = true
    const release = () => {
      submitLock.current = false
    }

    if (isEdit && initial) {
      update.mutate(
        { id: initial.id, name: trimmed },
        { onSuccess: () => { pop(); release() }, onError: () => release() },
      )
    } else {
      create.mutate(trimmed, { onSuccess: () => { pop(); release() }, onError: () => release() })
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <DialogTitle>{isEdit ? 'Редактировать категорию' : 'Создать категорию'}</DialogTitle>
      <DialogDescription>
        {isEdit ? 'Измените название категории.' : 'Добавьте новую категорию.'}
      </DialogDescription>
      <div className="mt-4 space-y-1.5">
        <label className="text-sm font-medium" htmlFor="category-name">
          Название
        </label>
        <Input
          id="category-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Название категории"
          disabled={isPending}
          className="rounded-lg"
        />
        {error && <span className="text-sm text-destructive">{error}</span>}
      </div>
      <DialogFooter className="mt-4">
        <DialogClose asChild>
          <Button type="button" variant="outline" className="rounded-lg" disabled={isPending}>
            Отмена
          </Button>
        </DialogClose>
        <Button type="submit" className="rounded-lg" disabled={isPending || !name.trim()}>
          {isPending ? 'Сохранение...' : isEdit ? 'Сохранить' : 'Создать'}
        </Button>
      </DialogFooter>
    </form>
  )
}