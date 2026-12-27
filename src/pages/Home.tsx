import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useArticles } from '@/hooks/useArticles'
import { useCategories } from '@/hooks/useCategories'
import { ArticleCard } from '@/features/articles/ArticleCard'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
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
  Check,
  FileText,
  AlertCircle,
} from 'lucide-react'

export function Home() {
  const [limit] = useState(10)
  const [offset, setOffset] = useState(0)
  const [sortBy, setSortBy] = useState<ArticleListParams['sort_by']>('created_at')
  const [order, setOrder] = useState<ArticleListParams['order']>('desc')
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null)

  const { data: categories, isLoading: categoriesLoading } = useCategories()
  const params: ArticleListParams = {
    limit,
    offset,
    sort_by: sortBy,
    order,
    ...(selectedCategoryId !== null ? { category_id: selectedCategoryId } : {}),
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
        <aside className="lg:sticky lg:top-6 lg:w-80 flex-shrink-0">
          <Card className="overflow-hidden">
            <div className="border-b border-border bg-muted/50 p-5">
              <h2 className="text-lg font-semibold">Категории</h2>
              <p className="text-xs text-muted-foreground">Выберите раздел для фильтрации</p>
            </div>
            <div className="p-4 space-y-2">
              <Button
                variant={selectedCategoryId === null ? 'default' : 'outline'}
                size="sm"
                className="w-full text-left justify-between"
                onClick={() => handleCategoryChange(null)}
              >
                Все категории
                {selectedCategoryId === null && <Check className="h-4 w-4 ml-2" />}
              </Button>
              {categoriesLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full rounded-lg" />
                ))
              ) : (
                categories?.map((category: Category) => (
                  <Button
                    key={category.id}
                    variant={selectedCategoryId === category.id ? 'default' : 'outline'}
                    size="sm"
                    className="w-full text-left justify-between"
                    onClick={() => handleCategoryChange(category.id)}
                  >
                    {category.name}
                    {selectedCategoryId === category.id && <Check className="h-4 w-4 ml-2" />}
                  </Button>
                ))
              )}
            </div>
          </Card>
        </aside>

        {/* Правая колонка: статьи */}
        <section className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-6">
            <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
            <select
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value as ArticleListParams['sort_by'])}
            >
              <option value="created_at">Дата создания</option>
              <option value="updated_at">Дата обновления</option>
              <option value="title">Заголовок</option>
            </select>
            <select
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              value={order}
              onChange={(e) => handleOrderChange(e.target.value as ArticleListParams['order'])}
            >
              <option value="desc">По убыванию</option>
              <option value="asc">По возрастанию</option>
            </select>
          </div>

          <div className="space-y-6">
            {isLoading && (
              <div className="grid gap-4 md:grid-cols-2">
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
                  {selectedCategoryId ? 'Статей в этой категории пока нет' : 'Статей пока нет'}
                </h2>
                <p className="text-sm text-muted-foreground">
                  Здесь появятся публикации сообщества
                </p>
              </div>
            )}
            {!isLoading && !isError && items.length > 0 && (
              <div className="grid gap-4 md:grid-cols-2 animate-slide-up">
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
                  className="rounded-xl"
                  disabled={offset === 0}
                  onClick={() => setOffset(Math.max(0, offset - limit))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Назад
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-xl"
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
