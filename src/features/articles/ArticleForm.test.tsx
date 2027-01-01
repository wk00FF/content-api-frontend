import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { createRoot } from 'react-dom/client'
import { act } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ArticleForm } from './ArticleForm'
import { useCategories } from '@/hooks/useCategories'
import { useTags } from '@/hooks/useTags'
import { useCreateArticle } from '@/hooks/useArticleMutations'
import { toast } from 'sonner'

vi.mock('@/hooks/useCategories', () => ({
  useCategories: vi.fn(),
}))

vi.mock('@/hooks/useTags', () => ({
  useTags: vi.fn(),
}))

vi.mock('@/hooks/useArticleMutations', () => ({
  useCreateArticle: vi.fn(),
  useUpdateArticle: vi.fn(() => ({ isPending: false })),
  useDeleteCover: vi.fn(() => ({ isPending: false })),
}))

const { blocksToFullHTMLMock } = vi.hoisted(() => ({
  blocksToFullHTMLMock: vi.fn(() => Promise.resolve('<p>content</p>')),
}))

vi.mock('@blocknote/react', () => ({
  useCreateBlockNote: () => ({
    document: [],
    blocksToFullHTML: blocksToFullHTMLMock,
    tryParseHTMLToBlocks: vi.fn(),
    replaceBlocks: vi.fn(),
  }),
  FormattingToolbar: () => null,
}))

vi.mock('@blocknote/shadcn', () => ({
  BlockNoteView: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}))

const mockedUseCategories = vi.mocked(useCategories)
const mockedUseTags = vi.mocked(useTags)
const mockedUseCreateArticle = vi.mocked(useCreateArticle)

const createMockQuery = (overrides: Record<string, unknown> = {}) => ({
  data: undefined,
  isLoading: false,
  isError: false,
  error: null,
  ...overrides,
})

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
          <ArticleForm />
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

describe('ArticleForm: валидация заголовка', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedUseCategories.mockReturnValue(createMockQuery() as never)
    mockedUseTags.mockReturnValue(createMockQuery() as never)
    mockedUseCreateArticle.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as never)
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('показывает toast и не отправляет запрос при пустом заголовке', async () => {
    const toastErrorSpy = vi.spyOn(toast, 'error')
    const mutateAsync = vi.fn()
    mockedUseCreateArticle.mockReturnValue({
      mutateAsync,
      isPending: false,
    } as never)

    const { container, unmount } = renderForm()

    await act(async () => {
      container.querySelector('form')?.dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      )
    })

    expect(toastErrorSpy).toHaveBeenCalledWith('Заголовок не может быть пустым')
    expect(mutateAsync).not.toHaveBeenCalled()

    toastErrorSpy.mockRestore()
    unmount()
  })
})

describe('ArticleForm: двойная отправка', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedUseCategories.mockReturnValue(createMockQuery() as never)
    mockedUseTags.mockReturnValue(createMockQuery() as never)
  })

  afterEach(() => {
    document.body.innerHTML = ''
    blocksToFullHTMLMock.mockReset()
    blocksToFullHTMLMock.mockResolvedValue('<p>content</p>')
  })

  it('не вызывает blocksToFullHTML и мутацию дважды при двойном submit', async () => {
    let resolveHtml!: (value: string) => void
    const deferred = new Promise<string>((resolve) => {
      resolveHtml = resolve
    })
    blocksToFullHTMLMock.mockReturnValue(deferred)

    const mutateAsync = vi.fn().mockResolvedValue({ id: 1 })
    mockedUseCreateArticle.mockReturnValue({
      mutateAsync,
      isPending: false,
    } as never)

    const { container, unmount } = renderForm()

    const titleInput = container.querySelector('input') as HTMLInputElement
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )?.set
      setter?.call(titleInput, 'Новый заголовок')
      titleInput.dispatchEvent(new Event('input', { bubbles: true }))
    })

    // Первый submit
    let firstSubmit!: Promise<void>
    await act(async () => {
      firstSubmit = (async () => {
        container.querySelector('form')?.dispatchEvent(
          new Event('submit', { bubbles: true, cancelable: true }),
        )
      })()
      // Второй submit до завершения blocksToFullHTML
      container.querySelector('form')?.dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      )
    })

    expect(blocksToFullHTMLMock).toHaveBeenCalledTimes(1)

    // Разрешаем deferred Promise
    await act(async () => {
      resolveHtml('<p>content</p>')
      await firstSubmit
    })

    expect(mutateAsync).toHaveBeenCalledTimes(1)

    // Форма снова может отправляться
    blocksToFullHTMLMock.mockResolvedValue('<p>content2</p>')
    await act(async () => {
      container.querySelector('form')?.dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      )
    })
    expect(blocksToFullHTMLMock).toHaveBeenCalledTimes(2)

    unmount()
  })
})

describe('ArticleForm: ошибки справочников', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedUseCreateArticle.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as never)
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('показывает ошибку загрузки категорий рядом с полем', async () => {
    mockedUseCategories.mockReturnValue(
      createMockQuery({
        isLoading: false,
        isError: true,
        error: new Error('boom'),
      }) as never,
    )
    mockedUseTags.mockReturnValue(createMockQuery() as never)

    const { container, unmount } = renderForm()

    expect(container.textContent).toContain('Не удалось загрузить категории')
    expect(container.textContent).not.toContain('Загрузка категорий')

    unmount()
  })

  it('показывает ошибку загрузки тегов рядом с полем', async () => {
    mockedUseCategories.mockReturnValue(createMockQuery() as never)
    mockedUseTags.mockReturnValue(
      createMockQuery({
        isLoading: false,
        isError: true,
        error: new Error('boom'),
      }) as never,
    )

    const { container, unmount } = renderForm()

    expect(container.textContent).toContain('Не удалось загрузить теги')
    expect(container.textContent).not.toContain('Загрузка тегов')

    unmount()
  })

  it('позволяет отправить форму при ошибках справочников', async () => {
    mockedUseCategories.mockReturnValue(
      createMockQuery({
        isLoading: false,
        isError: true,
        error: new Error('boom'),
      }) as never,
    )
    mockedUseTags.mockReturnValue(
      createMockQuery({
        isLoading: false,
        isError: true,
        error: new Error('boom'),
      }) as never,
    )

    const mutateAsync = vi.fn().mockResolvedValue({ id: 1 })
    mockedUseCreateArticle.mockReturnValue({
      mutateAsync,
      isPending: false,
    } as never)

    const { container, unmount } = renderForm()

    const titleInput = container.querySelector('input') as HTMLInputElement
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value',
      )?.set
      setter?.call(titleInput, 'Новый заголовок')
      titleInput.dispatchEvent(new Event('input', { bubbles: true }))
    })

    await act(async () => {
      container.querySelector('form')?.dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      )
    })

    expect(mutateAsync).toHaveBeenCalledTimes(1)
    expect(mutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Новый заголовок' }),
    )

    unmount()
  })
})