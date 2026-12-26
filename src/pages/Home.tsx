import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useArticles } from '@/hooks/useArticles'
import { ArticleCard } from '@/features/articles/ArticleCard'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { ArticleListParams } from '@/types/article'
import { useWsChannel } from '@/ws/useWs'
import { applyArticleListEvent } from '@/ws/handlers'
import type { WsMessage } from '@/ws/types'
import { getApiErrorMessage } from '@/lib/errors'

export function Home() {
  const [limit] = useState(10)
  const [offset, setOffset] = useState(0)
  const [sortBy, setSortBy] = useState<ArticleListParams['sort_by']>('created_at')
  const [order, setOrder] = useState<ArticleListParams['order']>('desc')

  const params: ArticleListParams = { limit, offset, sort_by: sortBy, order }
  const { data, isLoading, isError, error } = useArticles(params)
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

  return (
    <div className="container-page py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Лента статей</h1>
        <p className="text-sm text-muted-foreground">
          Последние публикации сообщества
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="text-sm flex flex-col sm:flex-row sm:items-center gap-1">
          Сортировка:
          <select
            className="rounded border border-border bg-background px-2 py-1"
            value={sortBy}
            onChange={(e) => handleSortChange(e.target.value as ArticleListParams['sort_by'])}
          >
            <option value="created_at">Дата создания</option>
            <option value="updated_at">Дата обновления</option>
            <option value="title">Заголовок</option>
          </select>
        </label>
        <label className="text-sm flex flex-col sm:flex-row sm:items-center gap-1">
          Порядок:
          <select
            className="rounded border border-border bg-background px-2 py-1"
            value={order}
            onChange={(e) => handleOrderChange(e.target.value as ArticleListParams['order'])}
          >
            <option value="desc">По убыванию</option>
            <option value="asc">По возрастанию</option>
          </select>
        </label>
      </div>

      {isLoading && (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-3 rounded-lg border border-border p-4">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
            </div>
          ))}
        </div>
      )}
      {isError && (
        <div className="text-destructive">
          {getApiErrorMessage(error, 'Ошибка загрузки')}
        </div>
      )}
      {!isLoading && !isError && items.length === 0 && (
        <div className="py-12 text-center text-muted-foreground">
          Статей пока нет
        </div>
      )}

      <div className="space-y-4">
        {items.map((article) => (
          <ArticleCard key={article.id} article={article} />
        ))}
      </div>

      {!isLoading && !isError && total > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            disabled={offset === 0}
            onClick={() => setOffset(Math.max(0, offset - limit))}
          >
            Назад
          </Button>
          <Button
            variant="outline"
            disabled={offset + limit >= total}
            onClick={() => setOffset(offset + limit)}
          >
            Вперёд
          </Button>
          <span className="text-sm text-muted-foreground">
            Показано {offset + 1}–{Math.min(offset + limit, total)} из {total}
          </span>
        </div>
      )}
    </div>
  )
}
