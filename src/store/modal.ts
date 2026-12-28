import { create } from 'zustand'

export type ModalType =
  | 'articleForm'
  | 'login'
  | 'register'
  | 'commentForm'
  | 'confirmDelete'
  | 'categoryForm'
  | 'tagForm'
  | 'profile'
  | (string & {})

export type ModalEntry = {
  id: string
  type: ModalType
  props?: Record<string, unknown>
}

type ModalState = {
  stack: ModalEntry[]
  push: (type: ModalType, props?: Record<string, unknown>) => void
  pop: () => void
  closeAll: () => void
  remove: (id: string) => void
}

export const useModalStore = create<ModalState>((set) => ({
  stack: [],
  push: (type, props) => {
    const id = crypto.randomUUID()
    set((state) => ({ stack: [...state.stack, { id, type, props }] }))
  },
  pop: () => {
    set((state) => (state.stack.length > 0 ? { stack: state.stack.slice(0, -1) } : state))
  },
  closeAll: () => set({ stack: [] }),
  remove: (id) =>
    set((state) => ({ stack: state.stack.filter((entry) => entry.id !== id) })),
}))
