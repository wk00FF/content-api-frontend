import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useArticles } from '@/hooks/useArticles'
import { useCategories } from '@/hooks/useCategories'
import { ArticleCard } from '@/features/articles/ArticleCard'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { ArticleListParams } from '@/types/article'
import { useWsChannel } from '@/ws/useWs'
import { applyArticleListEvent } from '@/ws/handlers'
import type { WsMessage } from '@/ws/types'
import { getApiErrorMessage } from '@/lib/errors'
import { ArrowUpDown, ChevronLeft, ChevronRight, FileText, AlertCircle, Sparkles, FolderOpen } from 'lucide-react'

export function Home() {
  const [limit] = useState(10)
  const [offset, setOffset] = useState(0)
  const [sortBy, setSortBy] = useState<ArticleListParams['sort_by']>('created_at')
  const [order, setOrder] = useState<ArticleListParams['order']>('desc')
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | undefined>(undefined)

  const params: ArticleListParams = {
    limit,
    offset,
    sort_by: sortBy,
    order,
    category_id: selectedCategoryId,
  }
  const { data, isLoading, isError, error } = useArticles(params)
  const { data: categories, isLoading: categoriesLoading } = useCategories()
  const queryClient = useQueryClient()
  useWsChannel('/ws/articles', (msg: WsMessage) => {
    applyArticleListEvent(queryClient, msg)
  })

  const total = data?.total ?? 0
  const items = data?.items ?? []

  const handleSortChange = (newSort: ArticleListParams['sort_by']) => {
    setSortBy(newSort)
    setOffset(0)
  }
  const handleOrderChange = (newOrder: ArticleListParams['order']) => {
    setOrder(newOrder)
    setOffset(0)
  }
  const handleCategorySelect = (categoryId: number | undefined) => {
    setSelectedCategoryId(categoryId)
    setOffset(0)
  }

  return (
    <div className="container-page py-10 space-y-10 animate-fade-in">
      <section className="relative overflow-hidden rounded-3xl gradient-bg p-8 md:p-12 text-white shadow-2xl shadow-primary/30">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.25),transparent_60%)]" />
        <div className="relative max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/20 backdrop-blur px-3 py-1 text-xs font-medium mb-4">
            <Sparkles className="h-3.5 w-3.5" />
            Сообщество авторов
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-3">
            Лента статей
          </h1>
          <p className="text-white/80 text-lg">
            Последние публикации сообщества — читайте, обсуждайте, ставьте лайки.
          </p>
        </div>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
          <select
            className="rounded-xl border border-border bg-card px-3 py-2 text-sm shadow-sm focus:ring-2 focus:ring-primary/30 outline-none"
            value={sortBy}
            onChange={(e) => handleSortChange(e.target.value as ArticleListParams['sort_by'])}
          >
            <option value="created_at">Дата создания</option>
            <option value="updated_at">Дата обновления</option>
            <option value="title">Заголовок</option>
          </select>
          <select
            className="rounded-xl border border-border bg-card px-3 py-2 text-sm shadow-sm focus:ring-2 focus:ring-primary/30 outline-none"
            value={order}
            onChange={(e) => handleOrderChange(e.target.value as ArticleListParams['order'])}
          >
            <option value="desc">По убыванию</option>
            <option value="asc">По возрастанию</option>
          </select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="space-y-3">
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <FolderOpen className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold">Категории</h2>
            </div>
            {categoriesLoading && (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-8 w-full" />
                ))}
              </div>
            )}
            {!categoriesLoading && (
              <ul className="space-y-1">
                <li>
                  <button
                    type="button"
                    onClick={() => handleCategorySelect(undefined)}
                    className={`w-full text-left rounded-xl px-3 py-2 text-sm transition-colors ${
                      selectedCategoryId === undefined
                        ? 'bg-primary text-primary-foreground'
                        : 'hover:bg-accent'
                    }`}
                  >
                    Все категории
                  </button>
                </li>
                {(categories ?? []).map((category) => (
                  <li key={category.id}>
                    <button
                      type="button"
                      onClick={() => handleCategorySelect(category.id)}
                      className={`w-full text-left rounded-xl px-3 py-2 text-sm transition-colors ${
                        selectedCategoryId === category.id
                          ? 'bg-primary text-primary-foreground'
                          : 'hover:bg-accent'
                      }`}
                    >
                      {category.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>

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
              <h2 className="text-lg font-semibold">Статей пока нет</h2>
              <p className="text-sm text-muted-foreground">Здесь появятся публикации сообщества</p>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2 animate-slide-up">
            {items.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>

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
      </div>
    </div>
  )
}
