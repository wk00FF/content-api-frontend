import { useParams, useNavigate } from 'react-router-dom'
import { ArticleForm } from '@/features/articles/ArticleForm'
import { useArticle } from '@/hooks/useArticle'
import { useAuth } from '@/hooks/useAuth'
import { Navigate } from 'react-router-dom'
import { getApiErrorMessage } from '@/lib/errors'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { NotFoundPage } from './NotFoundPage'

export function ArticleEditorPage() {
  const { id } = useParams<{ id: string }>()
  const articleId = id ? Number(id) : NaN
  const validId = Number.isSafeInteger(articleId) && articleId > 0
  const navigate = useNavigate()
  const { isAuthenticated, user, isInitialized } = useAuth()

  const { data: article, isLoading, isError, error } = useArticle(
    validId ? articleId : 0,
    isInitialized && isAuthenticated && validId,
  )

  if (!isInitialized) {
    return (
      <Card className="p-6 max-w-2xl mx-auto rounded-2xl border border-border bg-card">
        <Skeleton className="h-9 w-32 rounded-xl" />
        <div className="space-y-3 mt-4">
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      </Card>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (!validId) {
    return <NotFoundPage />
  }

  if (isLoading) {
    return (
      <Card className="p-6 max-w-2xl mx-auto rounded-2xl border border-border bg-card">
        <Skeleton className="h-9 w-32 rounded-xl" />
        <div className="space-y-3 mt-4">
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      </Card>
    )
  }

  if (isError) {
    return (
      <Card className="p-6 max-w-2xl mx-auto rounded-2xl border border-border bg-card">
        <p className="text-destructive">
          {getApiErrorMessage(error, 'Ошибка загрузки статьи')}
        </p>
      </Card>
    )
  }

  if (validId && !article) {
    return (
      <Card className="p-6 max-w-2xl mx-auto rounded-2xl border border-border bg-card">
        <p className="text-muted-foreground">Статья не найдена</p>
      </Card>
    )
  }

  if (validId && article && article.user?.id !== user?.id && !user?.is_superuser) {
    return (
      <Card className="p-6 max-w-2xl mx-auto rounded-2xl border border-border bg-card">
        <p className="text-muted-foreground">Нет доступа к редактированию</p>
      </Card>
    )
  }

  return (
    <Card className="p-6 max-w-2xl mx-auto rounded-2xl border border-border bg-card">
      <ArticleForm
        key={article?.id ?? 'new'}
        initial={article ?? undefined}
        onDone={() => {
          if (article) {
            navigate(`/articles/${article.id}`)
          } else {
            navigate('/')
          }
        }}
      />
    </Card>
  )
}
