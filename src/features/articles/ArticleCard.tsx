import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import type { Article } from '@/types/article'

export function ArticleCard({ article }: { article: Article }) {
  const date = new Date(article.created_at).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <Link to={`/articles/${article.id}`} className="hover:underline">
            {article.title}
          </Link>
        </CardTitle>
        <div className="text-sm text-muted-foreground">
          {article.user?.name ?? 'Автор'} · {date}
          {article.category && (
            <span className="ml-2 rounded bg-muted px-2 py-0.5 text-xs">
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
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <Heart className="h-4 w-4" />
          {article.likes_count}
        </div>
      </CardContent>
    </Card>
  )
}