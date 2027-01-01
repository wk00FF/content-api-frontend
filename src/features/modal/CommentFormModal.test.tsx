import { describe, expect, it, vi, beforeEach } from 'vitest'
import { createRoot } from 'react-dom/client'
import { act, StrictMode } from 'react'
import { CommentFormModal } from './CommentFormModal'
import { useModalStore } from '@/store/modal'

vi.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogDescription: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogClose: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock('@/features/comments/CommentForm', () => ({
  CommentForm: ({ articleId }: { articleId: number }) => <div data-testid="comment-form">{articleId}</div>,
}))

function ModalStack() {
  const stack = useModalStore((state) => state.stack)
  return (
    <>
      {stack.map((entry) => (
        <CommentFormModal key={entry.id} props={entry.props} />
      ))}
    </>
  )
}

describe('CommentFormModal', () => {
  beforeEach(() => {
    useModalStore.setState({ stack: [] })
  })

  it('закрывает модалку при отсутствии articleId', () => {
    const pop = vi.fn()
    useModalStore.setState({ pop } as never)

    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    act(() => {
      root.render(<CommentFormModal props={{}} />)
    })

    expect(pop).toHaveBeenCalled()
    root.unmount()
  })

  it('рендерит форму при корректном articleId', () => {
    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    act(() => {
      root.render(<CommentFormModal props={{ articleId: 42 }} />)
    })

    expect(container.querySelector('[data-testid="comment-form"]')?.textContent).toBe('42')
    root.unmount()
  })

  it('в StrictMode вызывает pop ровно один раз при невалидном articleId', () => {
    const pop = vi.fn()
    useModalStore.setState({ pop } as never)

    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    act(() => {
      root.render(
        <StrictMode>
          <CommentFormModal props={{}} />
        </StrictMode>,
      )
    })

    expect(pop).toHaveBeenCalledTimes(1)
    root.unmount()
  })

  it('в StrictMode закрывает только верхнюю модалку при невалидном articleId', () => {
    useModalStore.getState().push('commentForm', { articleId: 7 })
    useModalStore.getState().push('commentForm', {})

    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    act(() => {
      root.render(<ModalStack />)
    })
    act(() => {})

    expect(container.querySelector('[data-testid="comment-form"]')?.textContent).toBe('7')

    root.unmount()
  })
})