import type { ComponentType } from 'react'
import type { ModalType } from '@/store/modal'
import { DialogTitle } from '@/components/ui/dialog'
import { ArticleFormModal } from './ArticleFormModal'
import { ConfirmDeleteModal } from './ConfirmDeleteModal'

type KnownModalType =
  | 'articleForm'
  | 'login'
  | 'register'
  | 'commentForm'
  | 'confirmDelete'
  | 'categoryForm'
  | 'tagForm'

type ModalProps = Record<string, unknown>

const modalStub = (type: string): ComponentType<{ props?: ModalProps }> => () => (
  <div className="bg-card border border-border rounded-2xl p-6 text-sm text-muted-foreground">
    <DialogTitle className="text-lg font-semibold">TODO: {type}</DialogTitle>
  </div>
)

const registry: Record<KnownModalType, ComponentType<{ props?: ModalProps }>> = {
  articleForm: ArticleFormModal,
  login: modalStub('login'),
  register: modalStub('register'),
  commentForm: modalStub('commentForm'),
  confirmDelete: ConfirmDeleteModal,
  categoryForm: modalStub('categoryForm'),
  tagForm: modalStub('tagForm'),
}

export function getModalComponent(type: ModalType): ComponentType<{ props?: ModalProps }> {
  return registry[type as KnownModalType] ?? modalStub(String(type))
}
