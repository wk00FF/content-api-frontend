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
import { uploadCover } from '@/api/articles'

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

vi.mock('@/api/articles', () => ({
  uploadCover: vi.fn(),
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
const mockedUploadCover = vi.mocked(uploadCover)

const createMockQuery = (overrides: Record<string, unknown> = {}) => ({
  data: undefined,
  isLoading: false,
  isError: false,
  error: null,
  ...overrides,
})

function renderForm(initial?: unknown) {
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
          <ArticleForm initial={initial as never} />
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

function setFiles(input: HTMLInputElement, files: File[]) {
  Object.defineProperty(input, 'files', {
    value: files,
    writable: true,
    configurable: true,
  })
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

    expect(blocksToFullHTMLMock).toHaveBeenCalledTimes(1)

    await act(async () => {
      resolveHtml('<p>content</p>')
      await firstSubmit
    })

    expect(mutateAsync).toHaveBeenCalledTimes(1)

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

describe('ArticleForm: защита от параллельной загрузки обложки', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedUseCategories.mockReturnValue(createMockQuery() as never)
    mockedUseTags.mockReturnValue(createMockQuery() as never)
    mockedUseCreateArticle.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as never)
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock')
  })

  afterEach(() => {
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('не вызывает uploadCover дважды при параллельных change', async () => {
    let resolveUpload!: (value: unknown) => void
    const deferred = new Promise((resolve) => {
      resolveUpload = resolve
    })
    mockedUploadCover.mockReturnValue(deferred as never)

    const initialArticle = {
      id: 1,
      title: 'Test',
      slug: 'test',
      content: '',
      tags: [],
      comments: [],
      likes_count: 0,
      is_liked: false,
      created_at: '',
      updated_at: '',
    }

    const { container, unmount } = renderForm(initialArticle)

    const input = container.querySelector('input[type="file"]') as HTMLInputElement

    const file1 = new File(['a'], 'first.png', { type: 'image/png' })
    const file2 = new File(['b'], 'second.png', { type: 'image/png' })

    await act(async () => {
      setFiles(input, [file1])
      input.dispatchEvent(new Event('change', { bubbles: true }))
      setFiles(input, [file2])
      input.dispatchEvent(new Event('change', { bubbles: true }))
    })

    expect(mockedUploadCover).toHaveBeenCalledTimes(1)
    expect(mockedUploadCover).toHaveBeenCalledWith(1, file1)

    await act(async () => {
      resolveUpload({ cover_url: 'url' })
      await deferred
    })

    const file3 = new File(['c'], 'third.png', { type: 'image/png' })
    await act(async () => {
      setFiles(input, [file3])
      input.dispatchEvent(new Event('change', { bubbles: true }))
    })

    expect(mockedUploadCover).toHaveBeenCalledTimes(2)

    unmount()
  })
})

describe('ArticleForm: обложка в режиме создания', () => {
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

  it('не вызывает uploadCover в режиме создания', async () => {
    const toastInfoSpy = vi.spyOn(toast, 'info')
    const createObjectURLSpy = vi.spyOn(URL, 'createObjectURL')

    const { container, unmount } = renderForm()

    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File(['a'], 'cover.png', { type: 'image/png' })

    await act(async () => {
      setFiles(input, [file])
      input.dispatchEvent(new Event('change', { bubbles: true }))
    })

    expect(toastInfoSpy).toHaveBeenCalledWith('Обложку можно добавить после создания статьи')
    expect(input.value).toBe('')
    expect(mockedUploadCover).not.toHaveBeenCalled()
    expect(createObjectURLSpy).not.toHaveBeenCalled()

    toastInfoSpy.mockRestore()
    createObjectURLSpy.mockRestore()
    unmount()
  })
})
