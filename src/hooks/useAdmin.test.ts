import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { updateCategory, deleteCategory } from '@/api/categories'
import { updateTag, deleteTag } from '@/api/tags'
import { useCategoriesAdmin, useTagsAdmin } from './useAdmin'

vi.mock('@/api/categories', () => ({
  listCategories: vi.fn(),
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
  deleteCategory: vi.fn(),
}))
vi.mock('@/api/tags', () => ({
  listTags: vi.fn(),
  createTag: vi.fn(),
  updateTag: vi.fn(),
  deleteTag: vi.fn(),
}))

const mockedUpdateCategory = vi.mocked(updateCategory)
const mockedDeleteCategory = vi.mocked(deleteCategory)
const mockedUpdateTag = vi.mocked(updateTag)
const mockedDeleteTag = vi.mocked(deleteTag)

function renderHookWithClient<T>(
  hook: () => T,
  queryClient: QueryClient,
): T {
  let result: T | null = null
  function Component() {
    result = hook()
    return null
  }
  renderToString(
    createElement(QueryClientProvider, { client: queryClient }, createElement(Component)),
  )
  return result!
}

describe('useCategoriesAdmin: инвалидация статей при изменении категории', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    vi.clearAllMocks()
    mockedUpdateCategory.mockResolvedValue({ id: 1, name: 'New', slug: 'new', created_at: '2024-01-01T00:00:00Z' } as never)
    mockedDeleteCategory.mockResolvedValue(undefined)

    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    })
  })

  afterEach(() => {
    queryClient.clear()
  })

  it('updateCategory инвалидирует categories, articles и article', async () => {
    const { update } = renderHookWithClient(() => useCategoriesAdmin(), queryClient)
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')

    await update.mutateAsync({ id: 1, name: 'New' })

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['categories'] })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['articles'] })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['article'] })
  })

  it('deleteCategory инвалидирует categories, articles и article', async () => {
    const { remove } = renderHookWithClient(() => useCategoriesAdmin(), queryClient)
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')

    await remove.mutateAsync(1)

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['categories'] })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['articles'] })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['article'] })
  })
})

describe('useTagsAdmin: инвалидация статей при изменении тега', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    vi.clearAllMocks()
    mockedUpdateTag.mockResolvedValue({ id: 1, name: 'New', slug: 'new', created_at: '2024-01-01T00:00:00Z' } as never)
    mockedDeleteTag.mockResolvedValue(undefined)

    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    })
  })

  afterEach(() => {
    queryClient.clear()
  })

  it('updateTag инвалидирует tags, articles и article', async () => {
    const { update } = renderHookWithClient(() => useTagsAdmin(), queryClient)
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')

    await update.mutateAsync({ id: 1, name: 'New' })

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['tags'] })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['articles'] })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['article'] })
  })

  it('deleteTag инвалидирует tags, articles и article', async () => {
    const { remove } = renderHookWithClient(() => useTagsAdmin(), queryClient)
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')

    await remove.mutateAsync(1)

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['tags'] })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['articles'] })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['article'] })
  })
})
