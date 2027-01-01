import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { createRoot } from 'react-dom/client'
import { act } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CommentForm } from './CommentForm'
import { useAuth } from '@/hooks/useAuth'
import { createComment } from '@/api/comments'

vi.mock('@/hooks/useAuth', () => ({
  useAuth: vi.fn(),
}))

vi.mock('@/api/comments', () => ({
  createComment: vi.fn(),
  replyToComment: vi.fn(),
}))

const mockedUseAuth = vi.mocked(useAuth)
const mockedCreateComment = vi.mocked(createComment)

function renderForm() {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })

  act(() => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <CommentForm articleId={1} />
        </MemoryRouter>
      </QueryClientProvider>,
    )
  })

  return {
    container,
    root,
    unmount: () => {
      root.unmount()
      container.remove()
    },
  }
}

function setText(container: HTMLElement, value: string) {
  const textarea = container.querySelector('textarea') as HTMLTextAreaElement
  const setter = Object.getOwnPropertyDescriptor(
    HTMLTextAreaElement.prototype,
    'value',
  )?.set
  setter?.call(textarea, value)
  textarea.dispatchEvent(new Event('input', { bubbles: true }))
}

describe('CommentForm: двойная отправка', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedUseAuth.mockReturnValue({
      user: { id: 1 } as never,
      token: 'token',
      isAuthenticated: true,
      isInitialized: true,
      setAuth: vi.fn(),
      logout: vi.fn(),
      init: vi.fn(),
    })
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('не вызывает createComment дважды при синхронном двойном submit', async () => {
    let resolveCreate!: (value: unknown) => void
    const deferred = new Promise((resolve) => {
      resolveCreate = resolve
    })
    mockedCreateComment.mockReturnValue(deferred as never)

    const { container, unmount } = renderForm()

    await act(async () => {
      setText(container, 'Текст комментария')
    })

    let firstSubmit!: Promise<void>
    await act(async () => {
      firstSubmit = (async () => {
        container.querySelector('form')?.dispatchEvent(
          new Event('submit', { bubbles: true, cancelable: true }),
        )
      })()
      container.querySelector('form')?.dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      )
    })

    expect(mockedCreateComment).toHaveBeenCalledTimes(1)

    await act(async () => {
      resolveCreate({ id: 1, text: 'Текст комментария' })
      await firstSubmit
    })

    await act(async () => {
      setText(container, 'Текст комментария 2')
    })

    await act(async () => {
      container.querySelector('form')?.dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      )
    })

    expect(mockedCreateComment).toHaveBeenCalledTimes(2)

    unmount()
  })

  it('повторно отправляет форму после ошибки API', async () => {
    mockedCreateComment.mockRejectedValueOnce(new Error('fail'))

    const { container, unmount } = renderForm()

    await act(async () => {
      setText(container, 'Текст комментария')
    })

    await act(async () => {
      container.querySelector('form')?.dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      )
    })

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })

    expect(mockedCreateComment).toHaveBeenCalledTimes(1)

    mockedCreateComment.mockResolvedValue({ id: 2, text: 'Текст комментария' } as never)

    await act(async () => {
      setText(container, 'Текст комментария')
    })

    await act(async () => {
      container.querySelector('form')?.dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      )
    })

    expect(mockedCreateComment).toHaveBeenCalledTimes(2)

    unmount()
  })
})
