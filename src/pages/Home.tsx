import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useArticles } from '@/hooks/useArticles'
import { useCategories } from '@/hooks/useCategories'
import { useDebounce } from '@/hooks/useDebounce'
import { ArticleCard } from '@/features/articles/ArticleCard'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import type { ArticleListParams, Category } from '@/types/article'
import { useWsChannel } from '@/ws/useWs'
import { applyArticleListEvent } from '@/ws/handlers'
import type { WsMessage } from '@/ws/types'
import { getApiErrorMessage } from '@/lib/errors'
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  AlertCircle,
  Search,
  X,
} from 'lucide-react'

export function Home() {
  const [limit] = useState(10)
  const [offset, setOffset] = useState(0)
  const [sortBy, setSortBy] = useState<ArticleListParams['sort_by']>('created_at')
  const [order, setOrder] = useState<ArticleListParams['order']>('desc')
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 350)

  const { data: categories, isLoading: categoriesLoading } = useCategories()
  const params: ArticleListParams = {
    limit,
    offset,
    sort_by: sortBy,
    order,
    ...(selectedCategoryId !== null ? { category_id: selectedCategoryId } : {}),
    ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
  }
  const { data, isLoading, isError, error } = useArticles(params)
  const queryClient = useQueryClient()
  useWsChannel('/ws/articles', (msg: WsMessage) => {
    applyArticleListEvent(queryClient, msg)
  })

  const total = data?.total ?? 0
  const items = data?.items ?? []

  const handleCategoryChange = (id: number | null) => {
    setSelectedCategoryId(id)
    setOffset(0)
  }

  const handleSearchChange = (value: string) => {
    setSearch(value)
    setOffset(0)
  }

  const handleSortChange = (newSort: ArticleListParams['sort_by']) => {
    setSortBy(newSort)
    setOffset(0)
  }

  const handleOrderChange = (newOrder: ArticleListParams['order']) => {
    setOrder(newOrder)
    setOffset(0)
  }

  return (
    <div className="container-page py-10 space-y-10 animate-fade-in">
      <h1 className="text-3xl font-bold mb-6">Лента статей</h1>
      <p className="text-muted-foreground mb-8">
        Последние публикации сообщества — читайте, обсуждайте, ставьте лайки.
      </p>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Левая колонка: категории статей */}
        <aside className="lg:sticky lg:top-6 lg:w-64 flex-shrink-0">
          <Card className="p-3">
            <div className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2 px-1">
              Категории
            </div>
            <div className="space-y-1">
              <button
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  selectedCategoryId === null
                    ? 'bg-primary/10 text-primary font-medium'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
                onClick={() => handleCategoryChange(null)}
              >
                Все категории
              </button>
              {categoriesLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-9 w-full rounded-lg" />
                ))
              ) : (
                categories?.map((category: Category) => (
                  <button
                    key={category.id}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      selectedCategoryId === category.id
                        ? 'bg-primary/10 text-primary font-medium'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                    onClick={() => handleCategoryChange(category.id)}
                  >
                    {category.name}
                  </button>
                ))
              )}
            </div>
          </Card>
        </aside>

        {/* Правая колонка: статьи */}
        <section className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-6">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input
                className="pl-9 pr-9 rounded-lg"
                placeholder="Поиск по статьям..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => handleSearchChange('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label="Очистить поиск"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
            <select
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value as ArticleListParams['sort_by'])}
            >
              <option value="created_at">Дата создания</option>
              <option value="updated_at">Дата обновления</option>
              <option value="title">Заголовок</option>
            </select>
            <select
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              value={order}
              onChange={(e) => handleOrderChange(e.target.value as ArticleListParams['order'])}
            >
              <option value="desc">По убыванию</option>
              <option value="asc">По возрастанию</option>
            </select>
          </div>

          <div className="space-y-6 animate-slide-up">
            {isLoading && (
              <div className="space-y-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="space-y-3 rounded-2xl border border-border bg-card p-5">
                    <Skeleton className="h-5 w-2/3" />
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-4/5" />
                  </div>
                ))}
              </div>
            )}
            {isError && (
              <div className="flex items-center gap-2 text-destructive bg-destructive/10 rounded-xl p-4">
                <AlertCircle className="h-5 w-5" />
                <span>{getApiErrorMessage(error, 'Ошибка загрузки')}</span>
              </div>
            )}
            {!isLoading && !isError && items.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <FileText className="h-12 w-12 text-muted-foreground mb-4" />
                <h2 className="text-lg font-semibold">
                  {debouncedSearch.trim()
                    ? `По запросу «${debouncedSearch.trim()}» ничего не найдено`
                    : selectedCategoryId
                      ? 'Статей в этой категории пока нет'
                      : 'Статей пока нет'}
                </h2>
                <p className="text-sm text-muted-foreground">
                  Здесь появятся публикации сообщества
                </p>
              </div>
            )}
            {!isLoading && !isError && items.length > 0 && (
              <div className="space-y-4">
                {items.map((article) => (
                  <ArticleCard key={article.id} article={article} />
                ))}
              </div>
            )}
            {!isLoading && !isError && total > limit && (
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-lg"
                  disabled={offset === 0}
                  onClick={() => setOffset(Math.max(0, offset - limit))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Назад
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-lg"
                  disabled={offset + limit >= total}
                  onClick={() => setOffset(offset + limit)}
                >
                  Вперёд
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
