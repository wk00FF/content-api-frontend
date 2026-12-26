import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useArticles } from '@/hooks/useArticles'
import { ArticleCard } from '@/features/articles/ArticleCard'
import { Button } from '@/components/ui/button'
import type { ArticleListParams } from '@/types/article'
import { useWsChannel } from '@/ws/useWs'
import { applyArticleListEvent } from '@/ws/handlers'
import type { WsMessage } from '@/ws/types'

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
    <div className="space-y-6 p-6">
      <h1 className="text-2xl font-bold">Лента статей</h1>

      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm">
          Сортировка:
          <select
            className="ml-2 rounded border border-input bg-background px-2 py-1"
            value={sortBy}
            onChange={(e) => handleSortChange(e.target.value as ArticleListParams['sort_by'])}
          >
            <option value="created_at">Дата создания</option>
            <option value="updated_at">Дата обновления</option>
            <option value="title">Заголовок</option>
          </select>
        </label>
        <label className="text-sm">
          Порядок:
          <select
            className="ml-2 rounded border border-input bg-background px-2 py-1"
            value={order}
            onChange={(e) => handleOrderChange(e.target.value as ArticleListParams['order'])}
          >
            <option value="desc">По убыванию</option>
            <option value="asc">По возрастанию</option>
          </select>
        </label>
      </div>

      {isLoading && <div>Загрузка...</div>}
      {isError && (
        <div className="text-destructive">
          Ошибка загрузки: {error instanceof Error ? error.message : 'неизвестная ошибка'}
        </div>
      )}
      {!isLoading && !isError && items.length === 0 && <div>Статей нет</div>}

      <div className="space-y-4">
        {items.map((article) => (
          <ArticleCard key={article.id} article={article} />
        ))}
      </div>

      {!isLoading && !isError && total > 0 && (
        <div className="flex items-center gap-3">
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
