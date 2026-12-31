import { describe, expect, it, vi, beforeEach } from 'vitest'
import { createRoot } from 'react-dom/client'
import { ArticleCard } from './ArticleCard'
import type { Article } from '@/types/article'
import type { User } from '@/types'

const mockMutate = vi.fn()
const mockIsPending = false

vi.mock('@/hooks/useLike', () => ({
  useArticleLike: vi.fn(() => ({
    mutate: mockMutate,
    isPending: mockIsPending,
  })),
}))

const baseArticle: Article = {
  id: 1,
  title: 'Тестовая статья',
  slug: 'testovaya-statiya',
  content: '<p>Контент статьи</p>',
  category: { id: 1, name: 'Новости', slug: 'novosti', created_at: '2024-01-01T00:00:00Z' },
  user: { id: 1, name: 'Автор', email: 'author@test.com', is_active: true, is_superuser: false, created_at: '2024-01-01T00:00:00Z', avatar_url: null } as User,
  tags: [{ id: 1, name: 'тег', slug: 'teg', created_at: '2024-01-01T00:00:00Z' }],
  comments: [],
  likes_count: 5,
  is_liked: false,
  cover_url: '/media/cover.jpg',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
}

function renderCard(article: Article) {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  root.render(<ArticleCard article={article} />)
  return { container, root, unmount: () => root.unmount() }
}

describe('ArticleCard', () => {
  beforeEach(() => {
    mockMutate.mockClear()
    document.body.innerHTML = ''
  })

  it('не оборачивает всю карточку в Link (нет вложенных интерактивных элементов)', () => {
    const { container, unmount } = renderCard(baseArticle)

    const card = container.querySelector('.card')
    expect(card).not.toBeNull()

    // Карточка не должна быть ссылкой
    expect(card?.closest('a')).toBeNull()

    // LikeButton должен быть кнопкой, не внутри ссылки
    const button = container.querySelector('button')
    expect(button).not.toBeNull()
    expect(button?.closest('a')).toBeNull()

    unmount()
  })

  it('заголовок статьи — ссылка на /articles/${id}', () => {
    const { container, unmount } = renderCard(baseArticle)

    const titleLink = container.querySelector('h2 a')
    expect(titleLink).not.toBeNull()
    expect(titleLink?.getAttribute('href')).toBe('/articles/1')
    expect(titleLink?.textContent).toBe('Тестовая статья')

    unmount()
  })

  it('обложка — ссылка на /articles/${id}', () => {
    const { container, unmount } = renderCard(baseArticle)

    const coverLink = container.querySelector('img[alt="Тестовая статья"]')
    expect(coverLink).not.toBeNull()
    expect(coverLink?.closest('a')?.getAttribute('href')).toBe('/articles/1')

    unmount()
  })

  it('клик по LikeButton не вызывает навигацию', () => {
    const { container, unmount } = renderCard(baseArticle)

    const button = container.querySelector('button')
    expect(button).not.toBeNull()

    button?.dispatchEvent(new MouseEvent('click', { bubbles: true }))

    expect(mockMutate).toHaveBeenCalledWith(false)

    unmount()
  })

  it('рендерит карточку без обложки, когда cover_url отсутствует', () => {
    const articleWithoutCover = { ...baseArticle, cover_url: null }
    const { container, unmount } = renderCard(articleWithoutCover)

    const img = container.querySelector('img')
    expect(img).toBeNull()

    const titleLink = container.querySelector('h2 a')
    expect(titleLink?.getAttribute('href')).toBe('/articles/1')

    unmount()
  })
})