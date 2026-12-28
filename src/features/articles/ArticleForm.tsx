import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCreateArticle, useUpdateArticle } from '@/hooks/useArticleMutations'
import { useCategories } from '@/hooks/useCategories'
import { useTags } from '@/hooks/useTags'
import type { Article, ArticleCreate } from '@/types/article'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export interface ArticleFormProps {
  initial?: Article | null
  onDone?: () => void
}

export function ArticleForm({ initial, onDone }: ArticleFormProps) {
  const navigate = useNavigate()
  const isEdit = !!initial
  const [title, setTitle] = useState(initial?.title ?? '')
  const [content, setContent] = useState(initial?.content ?? '')
  const [categoryId, setCategoryId] = useState<number | null>(
    initial?.category?.id ?? null,
  )
  const [tagIds, setTagIds] = useState<Set<number>>(
    new Set(initial?.tags.map((t) => t.id) ?? []),
  )

  const { data: categories, isLoading: categoriesLoading } = useCategories()
  const { data: tags, isLoading: tagsLoading } = useTags()

  const createMutation = useCreateArticle()
  const updateMutation = useUpdateArticle(isEdit ? initial!.id : 0)

  const isPending = createMutation.isPending || updateMutation?.isPending

  const isLoading = categoriesLoading || tagsLoading

  const handleTagToggle = (id: number) => {
    const next = new Set(tagIds)
    if (next.has(id)) {
      next.delete(id)
    } else {
      next.add(id)
    }
    setTagIds(next)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    const payload: ArticleCreate = {
      title: title.trim(),
      content: content.trim() || undefined,
      category_id: categoryId ?? undefined,
      tag_ids: Array.from(tagIds).length ? Array.from(tagIds) : undefined,
    }

    // При редактировании пустой контент отправляем как пустую строку,
    // чтобы можно было очистить поле. Для создания undefined допустим.
    if (isEdit && payload.content === undefined) {
      payload.content = ''
    }

    try {
      if (isEdit && updateMutation) {
        await updateMutation.mutateAsync(payload)
        if (onDone) onDone()
        else navigate(`/articles/${initial!.id}`)
      } else {
        const res = await createMutation.mutateAsync(payload)
        if (onDone) onDone()
        else navigate(`/articles/${res.id}`)
      }
    } catch {
      // Ошибка уже показана в onError хука
    }
  }

  const disabled = !title.trim() || isPending || isLoading

  return (
    <Card className="p-6 max-w-2xl mx-auto rounded-2xl border border-border bg-card">
      <div className="mb-6">
        <h2 className="text-xl font-semibold">{isEdit ? 'Редактировать статью' : 'Создать статью'}</h2>
        <p className="text-sm text-muted-foreground">
          Заполните заголовок и содержимое статьи.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Заголовок *</label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Введите заголовок статьи"
            disabled={isLoading}
            className="rounded-lg"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Содержание</label>
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Напишите текст статьи..."
            rows={8}
            disabled={isLoading}
            className="rounded-lg"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Категория</label>
          <select
            value={categoryId ?? ''}
            onChange={(e) => {
              const v = e.target.value
              setCategoryId(v === '' ? null : Number(v))
            }}
            disabled={isLoading || categoriesLoading}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 w-full"
          >
            <option value="">Без категории</option>
            {categoriesLoading ? (
              <option value="" disabled>
                Загрузка…
              </option>
            ) : (
              categories?.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))
            )}
          </select>
          {categoriesLoading && (
            <p className="text-xs text-muted-foreground">Загрузка категорий...</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Теги</label>
          <div className="flex flex-wrap gap-2">
            {tagsLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-9 w-24 rounded-full" />
              ))
            ) : (
              tags?.map((tag) => {
                const selected = tagIds.has(tag.id)
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => handleTagToggle(tag.id)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      selected
                        ? 'bg-primary/10 text-primary'
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    }`}
                  >
                    #{tag.name}
                  </button>
                )
              })
            )}
          </div>
          {tagsLoading && (
            <p className="text-xs text-muted-foreground">Загрузка тегов...</p>
          )}
        </div>

        <div className="flex items-center gap-3 pt-4">
          <Button
            type="submit"
            variant="default"
            disabled={disabled}
            className="rounded-lg"
          >
            {isPending ? (isEdit ? 'Сохранение...' : 'Создание...') : isEdit ? 'Сохранить' : 'Создать'}
          </Button>
          {onDone && (
            <Button
              type="button"
              variant="outline"
              onClick={onDone}
              disabled={isPending}
              className="rounded-lg"
            >
              Отмена
            </Button>
          )}
        </div>
      </form>
    </Card>
  )
}
