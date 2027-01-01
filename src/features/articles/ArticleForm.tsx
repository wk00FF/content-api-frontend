import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCreateArticle, useDeleteCover, useUpdateArticle } from '@/hooks/useArticleMutations'
import { useCategories } from '@/hooks/useCategories'
import { useTags } from '@/hooks/useTags'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { uploadCover } from '@/api/articles'
import type { Article, ArticleCreate } from '@/types/article'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { getApiErrorMessage } from '@/lib/errors'
import { resolveMediaUrl } from '@/lib/media'
import { Loader2, ImagePlus, Trash2 } from 'lucide-react'

import { useCreateBlockNote } from '@blocknote/react'
import { BlockNoteView } from '@blocknote/shadcn'
import { FormattingToolbar } from '@blocknote/react'

export interface ArticleFormProps {
  initial?: Article | null
  onDone?: () => void
}

const MAX_COVER_SIZE = 5 * 1024 * 1024
const ALLOWED_COVER_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export function ArticleForm({ initial, onDone }: ArticleFormProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isEdit = !!initial
  const [title, setTitle] = useState(initial?.title ?? '')
  const [categoryId, setCategoryId] = useState<number | null>(
    initial?.category?.id ?? null,
  )
  const [tagIds, setTagIds] = useState<Set<number>>(
    new Set(initial?.tags.map((t) => t.id) ?? []),
  )
  const [coverUrl, setCoverUrl] = useState<string | null>(initial?.cover_url ?? null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isUploadingCover, setIsUploadingCover] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const isSubmittingRef = useRef(false)
  const isUploadingCoverRef = useRef(false)

  useEffect(() => {
    if (!previewUrl) return
    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  const editor = useCreateBlockNote()

  useEffect(() => {
    if (!initial?.content) return
    const html = initial.content
    async function load() {
      const blocks = await editor.tryParseHTMLToBlocks(html)
      editor.replaceBlocks(editor.document, blocks)
    }
    load()
  }, [editor, initial?.content])

  const { data: categories, isLoading: categoriesLoading, isError: categoriesError, error: categoriesLoadError } = useCategories()
  const { data: tags, isLoading: tagsLoading, isError: tagsError, error: tagsLoadError } = useTags()

  const createMutation = useCreateArticle()
  const updateMutation = useUpdateArticle(isEdit ? initial!.id : 0)
  const deleteCoverMutation = useDeleteCover(isEdit ? initial!.id : 0)

  const uploadNewCover = async (file: File) => {
    setIsUploadingCover(true)
    try {
      const updated = await uploadCover(initial!.id, file)
      queryClient.invalidateQueries({ queryKey: ['article', initial!.id] })
      queryClient.invalidateQueries({ queryKey: ['articles'] })
      setCoverUrl(updated.cover_url ?? null)
      setPreviewUrl(null)
      toast.success('Обложка загружена')
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Не удалось загрузить обложку'))
      setPreviewUrl(null)
    } finally {
      isUploadingCoverRef.current = false
      setIsUploadingCover(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleDeleteCover = async () => {
    if (!isEdit || !initial) return
    try {
      await deleteCoverMutation.mutateAsync()
      setCoverUrl(null)
      setPreviewUrl(null)
      queryClient.invalidateQueries({ queryKey: ['article', initial.id] })
      queryClient.invalidateQueries({ queryKey: ['articles'] })
    } catch {
      // Ошибка уже показана в onError хука
    }
  }

  const handleCoverChange = (file: File | undefined) => {
    if (!file) return

    if (!ALLOWED_COVER_TYPES.includes(file.type)) {
      toast.error('Допустимые форматы обложки: JPEG, PNG, WebP')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    if (file.size > MAX_COVER_SIZE) {
      toast.error('Размер файла обложки должен быть не более 5 МБ')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    if (!isEdit) {
      toast.info('Обложку можно добавить после создания статьи')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    if (isUploadingCoverRef.current) return

    const url = URL.createObjectURL(file)
    setPreviewUrl(url)

    isUploadingCoverRef.current = true
    void uploadNewCover(file)
  }

  const isPending = createMutation.isPending || updateMutation?.isPending

  const isLoading = (categoriesLoading && !categoriesError) || (tagsLoading && !tagsError)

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
    if (isSubmittingRef.current) return
    if (!title.trim()) {
      toast.error('Заголовок не может быть пустым')
      return
    }

    isSubmittingRef.current = true
    try {
      const html = await editor.blocksToFullHTML(editor.document)

      // Проверяем, что в редакторе есть реальное содержимое, а не только
      // пустые блоки/пробелы/HTML-теги.
      const textContent = html
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim()
      if (!textContent) {
        toast.error('Содержание статьи не может быть пустым')
        return
      }

      const payload: ArticleCreate = {
        title: title.trim(),
        content: html,
        category_id: categoryId ?? undefined,
        tag_ids: Array.from(tagIds).length ? Array.from(tagIds) : undefined,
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
    } finally {
      isSubmittingRef.current = false
    }
  }

  const disabled = !title.trim() || isPending || isLoading || isUploadingCover

  return (
    <form onSubmit={handleSubmit} className="grid gap-3 md:grid-cols-[minmax(0,1fr)_360px]">
        {/* Left column: content editor */}
        <div className="flex flex-col min-h-0 order-2 md:order-1 space-y-1.5">
          <label className="text-sm font-medium">Содержание</label>
          <div className="rounded-lg border border-border bg-background p-2 h-[calc(90vh-260px)] min-h-[320px] overflow-y-auto">
            <BlockNoteView editor={editor} theme="light" formattingToolbar={false}>
              <FormattingToolbar />
            </BlockNoteView>
          </div>
        </div>

        {/* Right column: metadata */}
        <div className="flex flex-col gap-4 order-1 md:order-2">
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
          {categoriesError && (
            <p className="text-xs text-destructive">
              Не удалось загрузить категории: {getApiErrorMessage(categoriesLoadError, 'ошибка загрузки')}
            </p>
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
          {tagsError && (
            <p className="text-xs text-destructive">
              Не удалось загрузить теги: {getApiErrorMessage(tagsLoadError, 'ошибка загрузки')}
            </p>
          )}
        </div>

        <div className="space-y-1.5 rounded-2xl border border-border bg-muted/30 p-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-sm font-medium mb-1">Обложка</label>
            {!isEdit && (
              <span className="text-xs text-muted-foreground">
                Добавляется после создания статьи
              </span>
            )}
          </div>
          {previewUrl ? (
            <div className="relative overflow-hidden rounded-xl border border-border">
              <img src={previewUrl} alt="Предпросмотр обложки" className="h-24 w-full object-cover"/>
              {isUploadingCover && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                  <Loader2 className="h-6 w-6 animate-spin text-white" />
                </div>
              )}
            </div>
          ) : null}
          {
            coverUrl && !previewUrl && (
              <div className="overflow-hidden rounded-xl border border-border">
                <img src={resolveMediaUrl(coverUrl) ?? undefined} alt="Обложка статьи" className="h-24 w-full object-cover"/>
              </div>
            )
          }
          {
            isEdit?(
                <div className="flex flex-nowrap items-center gap-2">
                  <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => handleCoverChange(e.target.files?.[0])} disabled={isUploadingCover}/>
                  <Button type="button" variant="outline" size="sm" className="rounded-lg" disabled={isUploadingCover} onClick={() => fileInputRef.current?.click()}>
                    {isUploadingCover ? (<Loader2 className="h-4 w-4 animate-spin" />) : (<ImagePlus className="h-4 w-4" />)}
                    <span className="ml-2">{isUploadingCover ? 'Загрузка...' : 'Загрузить обложку'}</span>
                  </Button>
                  {coverUrl && !previewUrl && (
                    <Button type="button" variant="outline" size="sm" className="rounded-lg text-destructive" disabled={isUploadingCover || deleteCoverMutation.isPending} onClick={handleDeleteCover}>
                      <Trash2 className="h-4 w-4" />
                      <span className="ml-2">Удалить обложку</span>
                    </Button>
                  )}
                </div>
            ):(<p className="text-xs text-muted-foreground">Обложку можно добавить, открыв статью после создания и нажав «Загрузить обложку».</p>)
          }
        </div>

          <div className="flex items-center justify-center gap-3 pt-4">
            <Button type="submit" variant="default" disabled={disabled} className="rounded-lg">{isPending ? (isEdit ? 'Сохранение...' : 'Создание...') : isEdit ? 'Сохранить' : 'Создать'}</Button>
            {isEdit && isUploadingCover && (
              <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Загрузка обложки...
              </span>
            )}
            {onDone && (
              <Button type="button" variant="outline" onClick={onDone} disabled={isPending} className="rounded-lg">Отмена</Button>
            )}
          </div>

        </div>
      </form>
  )
}
