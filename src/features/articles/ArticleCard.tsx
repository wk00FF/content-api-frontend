import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import { LikeButton } from './LikeButton'
import { useArticleLike } from '@/hooks/useLike'
import type { Article } from '@/types/article'
import { UserAvatar } from '@/components/ui/user-avatar'
import { MessageCircle } from 'lucide-react'
import { resolveMediaUrl } from '@/lib/media'
import { sanitizeArticleHtml } from '@/lib/sanitize'

export function ArticleCard({ article }: { article: Article }) {
  const like = useArticleLike(article.id)
  const date = new Date(article.created_at).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  return (
    <Card className="flex flex-col min-h-[240px] bg-card border border-border rounded-2xl overflow-hidden p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-primary/40">
      {article.cover_url && (
        <Link to={`/articles/${article.id}`} className="block -mx-5 -mt-5 mb-3">
          <img
            src={resolveMediaUrl(article.cover_url) ?? undefined}
            alt={article.title}
            className="h-40 w-full object-cover"
            loading="lazy"
          />
        </Link>
      )}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {article.category && (
            <span className="inline-flex items-center rounded-full bg-primary/10 text-primary text-xs px-2 py-0.5">
              {article.category.name}
            </span>
          )}
        </div>
        <span className="text-xs text-muted-foreground">{date}</span>
      </div>
      <h2 className="text-xl font-semibold leading-snug mb-2 line-clamp-2">
        <Link to={`/articles/${article.id}`} className="text-inherit hover:underline">
          {article.title}
        </Link>
      </h2>
      <div className="flex items-center gap-2 mb-3">
        <UserAvatar
          user={article.user ? { username: article.user.name, avatar_url: article.user.avatar_url } : { username: '' }}
          size="sm"
        />
        <span className="text-sm text-muted-foreground">{article.user?.name ?? 'Автор'}</span>
      </div>

      {article.content && (
        <div className="max-h-32 overflow-hidden mb-4">
          <div
            className="bn-root bn-container bn-shadcn text-sm text-muted-foreground"
            data-color-scheme="light"
          >
            <div
              className="ProseMirror bn-editor bn-default-styles"
              dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(article.content) }}
            />
          </div>
        </div>
      )}

      {article.tags && article.tags.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-1.5">
          {article.tags.map((tag) => (
            <span
              key={tag.id}
              className="rounded-full bg-secondary text-secondary-foreground text-xs px-2 py-0.5"
            >
              #{tag.name}
            </span>
          ))}
        </div>
      )}
      <div className="mt-auto flex items-center gap-4 pt-2 border-t border-border/50">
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
