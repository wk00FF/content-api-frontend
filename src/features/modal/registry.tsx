import type { ComponentType } from 'react'
import type { ModalType } from '@/store/modal'
import { DialogTitle } from '@/components/ui/dialog'
import { ArticleFormModal } from './ArticleFormModal'
import { ConfirmDeleteModal } from './ConfirmDeleteModal'
import { LoginModal } from './LoginModal'
import { RegisterModal } from './RegisterModal'
import { CommentFormModal } from './CommentFormModal'
import { CategoryFormModal } from './CategoryFormModal'
import { TagFormModal } from './TagFormModal'
import { ProfileModal } from './ProfileModal'

type KnownModalType =
  | 'articleForm'
  | 'login'
  | 'register'
  | 'commentForm'
  | 'confirmDelete'
  | 'categoryForm'
  | 'tagForm'
  | 'profile'

type ModalProps = Record<string, unknown>

const modalStub = (type: string): ComponentType<{ props?: ModalProps }> => () => (
  <div className="bg-card border border-border rounded-2xl p-6 text-sm text-muted-foreground">
    <DialogTitle className="text-lg font-semibold">TODO: {type}</DialogTitle>
  </div>
)

const registry: Record<KnownModalType, ComponentType<{ props?: ModalProps }>> = {
  articleForm: ArticleFormModal,
  login: LoginModal,
  register: RegisterModal,
  commentForm: CommentFormModal,
  confirmDelete: ConfirmDeleteModal,
  categoryForm: CategoryFormModal,
  tagForm: TagFormModal,
  profile: ProfileModal,
}

export function getModalComponent(type: ModalType): ComponentType<{ props?: ModalProps }> {
  return registry[type as KnownModalType] ?? modalStub(String(type))
}
