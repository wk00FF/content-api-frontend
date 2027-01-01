import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { createRoot } from 'react-dom/client'
import { act } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ArticlePage } from './ArticlePage'
import { useAuthStore } from '@/store/auth'
import { getArticle, getArticleComments } from '@/api/articles'

vi.mock('@/api/articles', () => ({
  getArticle: vi.fn(),
  getArticleComments: vi.fn(),
}))

const mockedGetArticle = vi.mocked(getArticle)
const mockedGetComments = vi.mocked(getArticleComments)

const makeArticle = () => ({
  id: 1,
  title: 'Article',
  content: '<p>content</p>',
  slug: 'article-1',
  user: { id: 1, name: 'User', avatar_url: null, is_active: true, is_superuser: false, created_at: '2024-01-01T00:00:00Z', email: 'u@e.com' },
  category: null,
  tags: [],
  comments: [],
  likes_count: 0,
  is_liked: false,
  cover_url: null,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
})

function renderPage() {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  act(() => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/articles/1']}>
          <Routes>
            <Route path="/articles/:id" element={<ArticlePage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )
  })
  return { container, root, unmount: () => { root.unmount(); container.remove() } }
}

describe('ArticlePage', () => {
  beforeEach(() => {
    useAuthStore.getState().logout()
    mockedGetArticle.mockReset()
    mockedGetComments.mockReset()
  })
  afterEach(() => vi.clearAllMocks())

  it('статья отображается, пока комментарии загружаются', async () => {
    mockedGetArticle.mockResolvedValue(makeArticle() as never)
    mockedGetComments.mockImplementation(() => new Promise(() => {}))
    const { container, unmount } = renderPage()
    await act(async () => { await new Promise((r) => setTimeout(r, 50)) })
    expect(container.textContent).toContain('Article')
    unmount()
  })

  it('статья отображается при ошибке загрузки комментариев', async () => {
    mockedGetArticle.mockResolvedValue(makeArticle() as never)
    mockedGetComments.mockRejectedValue(new Error('fail'))
    const { container, unmount } = renderPage()
    await act(async () => { await new Promise((r) => setTimeout(r, 50)) })
    expect(container.textContent).toContain('Article')
    expect(container.textContent).toContain('Не удалось загрузить комментарии')
    unmount()
  })

  it('ошибка статьи показывает страницу ошибки', async () => {
    mockedGetArticle.mockRejectedValue(new Error('fail'))
    mockedGetComments.mockResolvedValue([])
    const { container, unmount } = renderPage()
    await act(async () => { await new Promise((r) => setTimeout(r, 50)) })
    expect(container.textContent).toContain('Ошибка загрузки')
    unmount()
  })
})
