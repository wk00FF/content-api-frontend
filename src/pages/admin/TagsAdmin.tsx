import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTagsAdmin } from '@/hooks/useAdmin'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { AlertCircle, Plus, Pencil, Trash2 } from 'lucide-react'
import { getApiErrorMessage } from '@/lib/errors'
import type { Tag } from '@/types/article'

function AdminTabs() {
  return (
    <nav className="flex gap-2 mb-6">
      <Link to="/admin/categories" className="px-3 py-1.5 rounded-lg text-sm text-muted-foreground hover:text-foreground">
        Категории
      </Link>
      <Link to="/admin/tags" className="px-3 py-1.5 rounded-lg text-sm font-medium text-foreground">
        Теги
      </Link>
      <Link to="/admin/users" className="px-3 py-1.5 rounded-lg text-sm text-muted-foreground hover:text-foreground">
        Пользователи
      </Link>
    </nav>
  )
}

export function TagsAdmin() {
  const { data, isLoading, isError, error, create, update, remove } = useTagsAdmin()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Tag | null>(null)
  const [name, setName] = useState('')

  const openCreate = () => { setEditing(null); setName(''); setShowForm(true) }
  const openEdit = (t: Tag) => { setEditing(t); setName(t.name); setShowForm(true) }
  const closeForm = () => { setShowForm(false); setEditing(null); setName('') }
  const submit = () => {
    if (!name.trim()) return
    if (editing) update.mutate({ id: editing.id, name: name.trim() }, { onSuccess: closeForm })
    else create.mutate(name.trim(), { onSuccess: closeForm })
  }
  const handleDelete = (t: Tag) => {
    if (window.confirm(`Удалить тег «${t.name}»?`)) remove.mutate(t.id)
  }

  return (
    <div className="container-page py-10 space-y-6">
      <AdminTabs />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Теги</h1>
        <Button onClick={openCreate} className="rounded-xl">
          <Plus className="h-4 w-4 mr-1" /> Добавить
        </Button>
      </div>

      {showForm && (
        <Card className="p-4 space-y-3">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Название тега" className="rounded-xl" />
          <div className="flex gap-2">
            <Button onClick={submit} disabled={!name.trim()} className="rounded-xl">{editing ? 'Сохранить' : 'Создать'}</Button>
            <Button variant="outline" onClick={closeForm} className="rounded-xl">Отмена</Button>
          </div>
        </Card>
      )}

      {isLoading && (<div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}</div>)}
      {isError && (<div className="flex items-center gap-2 text-destructive bg-destructive/10 rounded-xl p-4"><AlertCircle className="h-5 w-5" /><span>{getApiErrorMessage(error, 'Ошибка загрузки')}</span></div>)}
      {!isLoading && !isError && (data?.length ?? 0) === 0 && (<p className="text-muted-foreground">Тегов нет</p>)}
      {!isLoading && !isError && (data?.length ?? 0) > 0 && (
        <div className="space-y-3">
          {data!.map((t) => (
            <Card key={t.id} className="p-4 flex items-center justify-between gap-4">
              <div>
                <div className="font-medium">{t.name}</div>
                <div className="text-sm text-muted-foreground">{t.slug} · {new Date(t.created_at).toLocaleString()}</div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="rounded-xl" onClick={() => openEdit(t)}><Pencil className="h-4 w-4" /></Button>
                <Button variant="outline" size="sm" className="rounded-xl" onClick={() => handleDelete(t)}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}