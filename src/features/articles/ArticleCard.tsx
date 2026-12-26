import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import { LikeButton } from './LikeButton'
import { useArticleLike } from '@/hooks/useLike'
import type { Article } from '@/types/article'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { MessageCircle, Calendar, Tag } from 'lucide-react'

export function ArticleCard({ article }: { article: Article }) {
  const like = useArticleLike(article.id)
  const date = new Date(article.created_at).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  const preview =
    article.content && article.content.length > 160
      ? article.content.slice(0, 160) + '…'
      : article.content

  return (
    <Card className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card p-5 card-hover">
      <div className="absolute inset-x-0 top-0 h-1 gradient-bg opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {article.category && (
            <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground">
              <Tag className="h-3 w-3" />
              {article.category.name}
            </span>
          )}
        </div>
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Calendar className="h-3 w-3" />
          {date}
        </span>
      </div>
      <h2 className="text-lg font-semibold leading-snug mb-2">
        <Link
          to={`/articles/${article.id}`}
          className="hover:text-primary transition-colors line-clamp-2"
        >
          {article.title}
        </Link>
      </h2>
      <div className="flex items-center gap-2 mb-3">
        <Avatar className="h-7 w-7 ring-2 ring-background">
          <AvatarFallback className="gradient-bg text-white text-xs font-medium">
            {article.user?.name?.[0]?.toUpperCase() ?? '?'}
          </AvatarFallback>
        </Avatar>
        <span className="text-sm text-muted-foreground">{article.user?.name ?? 'Автор'}</span>
      </div>
      {preview && (
        <p className="text-sm text-muted-foreground line-clamp-3 mb-4">{preview}</p>
      )}
      {article.tags && article.tags.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-1.5">
          {article.tags.map((tag) => (
            <span
              key={tag.id}
              className="rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground"
            >
              #{tag.name}
            </span>
          ))}
        </div>
      )}
      <div className="flex items-center gap-4 pt-2 border-t border-border/50">
        <LikeButton
          likesCount={article.likes_count}
          isLiked={article.is_liked}
          onToggle={() => like.mutate(article.is_liked)}
          disabled={like.isPending}
        />
        <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MessageCircle className="h-4 w-4" />
          {article.comments?.length ?? 0}
        </span>
      </div>
    </Card>
  )
}
