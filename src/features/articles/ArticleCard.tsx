import { Link } from 'react-router-dom'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { LikeButton } from './LikeButton'
import { useArticleLike } from '@/hooks/useLike'
import type { Article } from '@/types/article'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { MessageCircle } from 'lucide-react'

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
    <Card className="rounded-xl border-border transition-shadow hover:shadow-lg">
      <CardHeader className="space-y-2">
        <div className="flex items-center justify-between">
          {article.category && (
            <span className="rounded-full bg-accent px-2 py-0.5 text-xs text-accent-foreground">
              {article.category.name}
            </span>
          )}
          <span className="text-xs text-muted-foreground">{date}</span>
        </div>
        <CardTitle className="text-xl font-semibold leading-snug">
          <Link
            to={`/articles/${article.id}`}
            className="hover:text-primary transition-colors line-clamp-2"
          >
            {article.title}
          </Link>
        </CardTitle>
        <div className="flex items-center gap-2">
          <Avatar className="h-6 w-6">
            <AvatarFallback className="bg-primary/10 text-primary text-xs">
              {article.user?.name?.[0] ?? '?'}
            </AvatarFallback>
          </Avatar>
          <span className="text-sm text-muted-foreground">{article.user?.name ?? 'Автор'}</span>
        </div>
      </CardHeader>
      <CardContent>
        {preview && (
          <p className="mb-3 text-sm text-muted-foreground line-clamp-3">{preview}</p>
        )}
        {article.tags && article.tags.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1">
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
        <div className="flex items-center gap-3">
          <LikeButton
            likesCount={article.likes_count}
            isLiked={article.is_liked}
            onToggle={() => like.mutate(article.is_liked)}
            disabled={like.isPending}
          />
          <span className="flex items-center gap-1 text-sm text-muted-foreground">
            <MessageCircle className="h-4 w-4" />
            {article.comments?.length ?? 0}
          </span>
        </div>
      </CardContent>
    </Card>
  )
}
