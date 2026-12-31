import type { QueryClient } from '@tanstack/react-query'
import type { WsMessage, LikeEvent } from './types'
import type { Article } from '@/types/article'
import type { Comment } from '@/types/comment'

type ArticleListData = { items: Article[]; total: number; [key: string]: unknown }

function updateArticleListCaches(queryClient: QueryClient, updater: (data: ArticleListData) => ArticleListData | null) {
  queryClient.getQueriesData({ queryKey: ['articles'] }).forEach(([key, data]) => {
    if (!data || typeof data !== 'object') return
    const d = data as ArticleListData
    if (!Array.isArray(d.items)) return
    const next = updater(d)
    if (next) queryClient.setQueryData(key, next)
  })
}

export function applyArticleListEvent(queryClient: QueryClient, msg: WsMessage): void {
  const type = msg.type
  const data = msg.data as Record<string, unknown>

  if (type === 'article_created') {
    // Backend sends a partial article payload (no author/category/tags/cover).
    // Do not insert it as a full Article; invalidate list queries so React Query
    // refetches complete data.
    queryClient.invalidateQueries({ queryKey: ['articles'] })
    return
  }

  if (type === 'article_updated') {
    const article = (data?.article ?? data) as Partial<Article>
    if (article?.id === undefined) return
    updateArticleListCaches(queryClient, (d) => {
      const idx = d.items.findIndex((a) => a.id === article.id)
      if (idx === -1) return d
      const items = [...d.items]
      const prev = items[idx]
      items[idx] = { ...prev, ...article, is_liked: prev.is_liked }
      return { ...d, items }
    })
    return
  }

  if (type === 'article_cover_updated') {
    const article = (data?.article ?? data) as Partial<Article>
    if (article?.id === undefined) return
    updateArticleListCaches(queryClient, (d) => {
      const idx = d.items.findIndex((a) => a.id === article.id)
      if (idx === -1) return d
      const items = [...d.items]
      items[idx] = { ...items[idx], ...article }
      return { ...d, items }
    })
    return
  }

  if (type === 'article_deleted') {
    const id = (data?.id ?? data?.article_id ?? (data?.article as Record<string, unknown>)?.id) as number
    updateArticleListCaches(queryClient, (d) => {
      if (!d.items.some((a) => a.id === id)) return d
      return { ...d, items: d.items.filter((a) => a.id !== id), total: Math.max(0, (d.total ?? d.items.length) - 1) }
    })
    return
  }

  if (type === 'article_cover_deleted') {
    const id = (data?.id ?? data?.article_id ?? (data?.article as Record<string, unknown>)?.id) as number
    updateArticleListCaches(queryClient, (d) => {
      const idx = d.items.findIndex((a) => a.id === id)
      if (idx === -1) return d
      const items = [...d.items]
      items[idx] = { ...items[idx], cover_url: null }
      return { ...d, items }
    })
    return
  }

  if (type === 'like_added' || type === 'like_removed') {
    const ev = data as unknown as LikeEvent
    if (ev?.target_type !== 'article') return
    updateArticleListCaches(queryClient, (d) => {
      const idx = d.items.findIndex((a) => a.id === ev.target_id)
      if (idx === -1) return d
      const items = [...d.items]
      items[idx] = { ...items[idx], likes_count: ev.likes_count }
      return { ...d, items }
    })
    return
  }
}

export function applyArticleEvent(queryClient: QueryClient, articleId: number, msg: WsMessage): void {
  const type = msg.type
  const data = msg.data as Record<string, unknown>

  if (type === 'article_deleted') {
    const id = (data?.id ?? data?.article_id ?? (data?.article as Record<string, unknown>)?.id) as number
    if (id !== undefined && id !== articleId) return
    if (id === undefined) {
      // Без известного ID не можем инвалидировать конкретный запрос —
      // очищаем кеш текущей статьи полностью (как было раньше).
      queryClient.removeQueries({ queryKey: ['article', articleId] })
      queryClient.removeQueries({ queryKey: ['article-comments', articleId] })
      return
    }
    // Инвалидируем активный запрос статьи, чтобы он повторно загрузился
    // и получил 404, переведя страницу в состояние «статья не найдена»,
    // а не продолжал показывать устаревшие данные.
    queryClient.invalidateQueries({ queryKey: ['article', articleId] })
    // Комментарии удаляем из кеша — для удалённой статьи они не нужны.
    queryClient.removeQueries({ queryKey: ['article-comments', articleId] })
    return
  }

  if (type === 'article_updated') {
    const article = (data?.article ?? data) as Partial<Article>
    if (article?.id !== undefined && article.id !== articleId) return
    queryClient.setQueryData(['article', articleId], (old: Article | undefined) => {
      if (!old) return old
      return { ...old, ...article, is_liked: old.is_liked }
    })
    return
  }

  if (type === 'article_cover_updated') {
    const article = (data?.article ?? data) as Partial<Article>
    if (article?.id !== undefined && article.id !== articleId) return
    queryClient.setQueryData(['article', articleId], (old: Article | undefined) => (old ? { ...old, ...article } : old))
    return
  }

  if (type === 'article_cover_deleted') {
    const id = (data?.id ?? data?.article_id ?? (data?.article as Record<string, unknown>)?.id) as number
    if (id !== undefined && id !== articleId) return
    queryClient.setQueryData(['article', articleId], (old: Article | undefined) => (old ? { ...old, cover_url: null } : old))
    return
  }

  if (type === 'like_added' || type === 'like_removed') {
    const ev = data as unknown as LikeEvent
    if (ev?.target_type !== 'article') return
    if (ev.target_id !== articleId) return
    queryClient.setQueryData(['article', articleId], (old: Article | undefined) => (old ? { ...old, likes_count: ev.likes_count } : old))
    return
  }
}

function findComment(comments: Comment[], id: number): Comment | null {
  for (const c of comments) {
    if (c.id === id) return c
    const found = findComment(c.replies ?? [], id)
    if (found) return found
  }
  return null
}

function updateCommentRecursive(comments: Comment[], id: number, updater: (c: Comment) => Comment): Comment[] {
  return comments.map((c) => {
    if (c.id === id) return updater(c)
    if (c.replies?.length) return { ...c, replies: updateCommentRecursive(c.replies, id, updater) }
    return c
  })
}

function removeCommentRecursive(comments: Comment[], id: number): { next: Comment[]; removed: boolean } {
  let removed = false
  const next = comments
    .filter((c) => {
      if (c.id === id) { removed = true; return false }
      return true
    })
    .map((c) => {
      if (c.replies?.length) {
        const r = removeCommentRecursive(c.replies, id)
        if (r.removed) removed = true
        return { ...c, replies: r.next }
      }
      return c
    })
  return { next, removed }
}

function insertComment(comments: Comment[], comment: Comment): { next: Comment[]; inserted: boolean } {
  if (!comment.parent_id) {
    if (comments.some((c) => c.id === comment.id)) return { next: comments, inserted: true }
    return { next: [comment, ...comments], inserted: true }
  }
  const parent = findComment(comments, comment.parent_id)
  if (!parent) return { next: comments, inserted: false }
  const next = updateCommentRecursive(comments, comment.parent_id, (p) => ({
    ...p,
    replies: [...(p.replies ?? []), comment],
  }))
  return { next, inserted: true }
}

export function applyCommentEvent(queryClient: QueryClient, articleId: number, msg: WsMessage): void {
  const type = msg.type
  const data = msg.data as Record<string, unknown>

  queryClient.setQueryData(['article-comments', articleId], (old: Comment[] | undefined) => {
    if (!Array.isArray(old)) {
      queryClient.invalidateQueries({ queryKey: ['article-comments', articleId] })
      return old
    }
    if (type === 'comment_created') {
      const comment = (data?.comment ?? data) as Comment
      const { next, inserted } = insertComment(old, comment)
      if (!inserted) {
        queryClient.invalidateQueries({ queryKey: ['article-comments', articleId] })
        return old
      }
      return next
    }
    if (type === 'comment_updated') {
      const comment = (data?.comment ?? data) as Partial<Comment> & { id: number }
      if (!findComment(old, comment.id)) {
        queryClient.invalidateQueries({ queryKey: ['article-comments', articleId] })
        return old
      }
      return updateCommentRecursive(old, comment.id, (c) => {
        return { ...c, ...comment, is_liked: c.is_liked }
      })
    }
    if (type === 'comment_deleted') {
      const id = (data?.id ?? data?.comment_id ?? (data?.comment as Record<string, unknown>)?.id) as number
      const { next, removed } = removeCommentRecursive(old, id)
      if (!removed) {
        queryClient.invalidateQueries({ queryKey: ['article-comments', articleId] })
        return old
      }
      return next
    }
    if (type === 'like_added' || type === 'like_removed') {
      const ev = data as unknown as LikeEvent
      if (ev?.target_type !== 'comment') return old
      if (!findComment(old, ev.target_id)) {
        queryClient.invalidateQueries({ queryKey: ['article-comments', articleId] })
        return old
      }
      return updateCommentRecursive(old, ev.target_id, (c) => ({ ...c, likes_count: ev.likes_count }))
    }
    return old
  })
}