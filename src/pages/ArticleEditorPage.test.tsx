import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { createRoot } from 'react-dom/client'
import { act } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ArticleEditorPage } from './ArticleEditorPage'
import { useAuthStore } from '@/store/auth'
import { getArticle } from '@/api/articles'

vi.mock('@/api/articles', () => ({
  getArticle: vi.fn(),
  getArticleComments: vi.fn(),
  createArticle: vi.fn(),
  updateArticle: vi.fn(),
  deleteArticle: vi.fn(),
  uploadCover: vi.fn(),
}))

const mockedGetArticle = vi.mocked(getArticle)

const makeUser = (id: number, isSuperuser = false) => ({
  id,
  email: `user${id}@example.com`,
  name: `User ${id}`,
  is_active: true,
  is_superuser: isSuperuser,
  created_at: '2024-01-01T00:00:00Z',
})

const makeArticle = (id: number, userId: number) => ({
  id,
  title: 'Article',
  content: '<p>content</p>',
  slug: `article-${id}`,
  user: makeUser(userId),
  category: null,
  tags: [],
  comments: [],
  likes_count: 0,
  is_liked: false,
  cover_url: null,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
})

function resetStore() {
  useAuthStore.getState().logout()
}

function renderEditor(initialPath: string) {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  act(() => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[initialPath]}>
          <Routes>
            <Route path="/login" element={<div>Login page</div>} />
            <Route path="/articles/new" element={<ArticleEditorPage />} />
            <Route path="/articles/:id/edit" element={<ArticleEditorPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )
  })

  return {
    container,
    root,
    queryClient,
    unmount: () => {
      root.unmount()
      container.remove()
    },
  }
}

describe('ArticleEditorPage: инициализация авторизации', () => {
  beforeEach(() => {
    resetStore()
    vi.clearAllMocks()
  })

  afterEach(() => {
    resetStore()
    vi.restoreAllMocks()
  })

  it('не редиректит на /login, пока isInitialized === false', () => {
    useAuthStore.setState({ isInitialized: false, isAuthenticated: false, user: null })
    mockedGetArticle.mockResolvedValue(makeArticle(1, 1))

    const { container, unmount } = renderEditor('/articles/1/edit')

expect(container.textContent).not.toContain('Login page')
    expect(container.querySelector('.animate-pulse')).not.toBeNull()
    expect(mockedGetArticle).not.toHaveBeenCalled()

    unmount()
  })

  it('показывает существующий Skeleton во время инициализации', () => {
    useAuthStore.setState({ isInitialized: false, isAuthenticated: false, user: null })

    const { container, unmount } = renderEditor('/articles/1/edit')

    expect(container.querySelector('.animate-pulse')).not.toBeNull()
    expect(container.textContent).not.toContain('Login page')

    unmount()
  })

  it('не запускает useArticle до завершения init и подтверждения авторизации', async () => {
    useAuthStore.setState({ isInitialized: false, isAuthenticated: false, user: null })
    mockedGetArticle.mockResolvedValue(makeArticle(1, 1))

    const { container, unmount } = renderEditor('/articles/1/edit')

    expect(mockedGetArticle).not.toHaveBeenCalled()

    await act(async () => {
      useAuthStore.setState({ isInitialized: true, isAuthenticated: true, user: makeUser(1) })
    })

    expect(mockedGetArticle).toHaveBeenCalledWith(1)
    expect(container.textContent).not.toContain('Login page')

    unmount()
  })

  it('после init неавторизованный пользователь перенаправляется на /login', async () => {
    useAuthStore.setState({ isInitialized: false, isAuthenticated: false, user: null })
    mockedGetArticle.mockResolvedValue(makeArticle(1, 1))

    const { container, unmount } = renderEditor('/articles/1/edit')

    expect(container.textContent).not.toContain('Login page')

    await act(async () => {
      useAuthStore.setState({ isInitialized: true, isAuthenticated: false, user: null })
    })

    expect(container.textContent).toContain('Login page')
    expect(mockedGetArticle).not.toHaveBeenCalled()

    unmount()
  })

  it('после init авторизованный пользователь видит форму редактирования', async () => {
    useAuthStore.setState({ isInitialized: false, isAuthenticated: false, user: null })
    mockedGetArticle.mockResolvedValue(makeArticle(1, 1))

    const { container, unmount } = renderEditor('/articles/1/edit')

    await act(async () => {
      useAuthStore.setState({ isInitialized: true, isAuthenticated: true, user: makeUser(1) })
    })

    expect(mockedGetArticle).toHaveBeenCalledWith(1)
    expect(container.textContent).not.toContain('Login page')
    expect(container.textContent).not.toContain('Статья не найдена')

    unmount()
  })
})

describe('ArticleEditorPage: некорректный ID', () => {
  beforeEach(() => {
    resetStore()
    vi.clearAllMocks()
  })

  afterEach(() => {
    resetStore()
    vi.restoreAllMocks()
  })

  it.each(['/articles/abc/edit', '/articles/1.5/edit', '/articles/0/edit'])(
    'показывает 404 на %s и не запрашивает статью',
    async (path) => {
      useAuthStore.setState({ isInitialized: true, isAuthenticated: true, user: makeUser(1) })
      mockedGetArticle.mockResolvedValue(makeArticle(1, 1))

      const { container, unmount } = renderEditor(path)

      expect(container.textContent).toContain('Страница не найдена')
      expect(container.textContent).not.toContain('Login page')
      expect(mockedGetArticle).not.toHaveBeenCalled()

      unmount()
    },
  )

  it('корректный ID продолжает открывать редактор', async () => {
    useAuthStore.setState({ isInitialized: true, isAuthenticated: true, user: makeUser(1) })
    mockedGetArticle.mockResolvedValue(makeArticle(1, 1))

    const { container, unmount } = renderEditor('/articles/1/edit')

    expect(mockedGetArticle).toHaveBeenCalledWith(1)
    expect(container.textContent).not.toContain('Страница не найдена')
    expect(container.textContent).not.toContain('Нет доступа к редактированию')

    unmount()
  })
})