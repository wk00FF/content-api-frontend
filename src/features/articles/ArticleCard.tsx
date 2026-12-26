import { Link } from 'react-router-dom'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { LikeButton } from './LikeButton'
import { useArticleLike } from '@/hooks/useLike'
import type { Article } from '@/types/article'

export function ArticleCard({ article }: { article: Article }) {
  const like = useArticleLike(article.id)
  const date = new Date(article.created_at).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const preview =
    article.content && article.content.length > 150
      ? article.content.slice(0, 150) + '…'
      : article.content

  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardHeader>
        <CardTitle className="text-lg font-semibold">
          <Link to={`/articles/${article.id}`} className="hover:underline">
            {article.title}
          </Link>
        </CardTitle>
        <div className="text-sm text-muted-foreground">
          {article.user?.name ?? 'Автор'} · {date}
          {article.category && (
            <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs">
              {article.category.name}
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {article.tags && article.tags.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1">
            {article.tags.map((tag) => (
              <span
                key={tag.id}
                className="rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground"
              >
                {tag.name}
              </span>
            ))}
          </div>
        )}
        {preview && (
          <p className="mb-3 text-sm text-muted-foreground line-clamp-3">{preview}</p>
        )}
        <LikeButton
          likesCount={article.likes_count}
          isLiked={article.is_liked}
          onToggle={() => like.mutate(article.is_liked)}
          disabled={like.isPending}
        />
      </CardContent>
    </Card>
  )
}
