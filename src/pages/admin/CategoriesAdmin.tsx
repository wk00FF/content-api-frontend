import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCategoriesAdmin } from '@/hooks/useAdmin'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { AlertCircle, Plus, Pencil, Trash2 } from 'lucide-react'
import { getApiErrorMessage } from '@/lib/errors'
import type { Category } from '@/types/article'

function AdminTabs() {
  return (
    <nav className="flex gap-2 mb-6">
      <Link to="/admin/categories" className="px-3 py-1.5 rounded-lg text-sm font-medium text-foreground">
        Категории
      </Link>
      <Link to="/admin/tags" className="px-3 py-1.5 rounded-lg text-sm text-muted-foreground hover:text-foreground">
        Теги
      </Link>
      <Link to="/admin/users" className="px-3 py-1.5 rounded-lg text-sm text-muted-foreground hover:text-foreground">
        Пользователи
      </Link>
    </nav>
  )
}

export function CategoriesAdmin() {
  const { data, isLoading, isError, error, create, update, remove } = useCategoriesAdmin()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [name, setName] = useState('')

  const openCreate = () => {
    setEditing(null)
    setName('')
    setShowForm(true)
  }
  const openEdit = (c: Category) => {
    setEditing(c)
    setName(c.name)
    setShowForm(true)
  }
  const closeForm = () => {
    setShowForm(false)
    setEditing(null)
    setName('')
  }
  const submit = () => {
    if (!name.trim()) return
    if (editing) {
      update.mutate({ id: editing.id, name: name.trim() }, { onSuccess: closeForm })
    } else {
      create.mutate(name.trim(), { onSuccess: closeForm })
    }
  }
  const handleDelete = (c: Category) => {
    if (window.confirm(`Удалить категорию «${c.name}»?`)) {
      remove.mutate(c.id)
    }
  }

  return (
    <div className="container-page py-10 space-y-6">
      <AdminTabs />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Категории</h1>
        <Button onClick={openCreate} className="rounded-xl">
          <Plus className="h-4 w-4 mr-1" /> Добавить
        </Button>
      </div>

      {showForm && (
        <Card className="p-4 space-y-3">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Название категории"
            className="rounded-xl"
          />
          <div className="flex gap-2">
            <Button onClick={submit} disabled={!name.trim()} className="rounded-xl">
              {editing ? 'Сохранить' : 'Создать'}
            </Button>
            <Button variant="outline" onClick={closeForm} className="rounded-xl">
              Отмена
            </Button>
          </div>
        </Card>
      )}

      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" />
          ))}
        </div>
      )}
      {isError && (
        <div className="flex items-center gap-2 text-destructive bg-destructive/10 rounded-xl p-4">
          <AlertCircle className="h-5 w-5" />
          <span>{getApiErrorMessage(error, 'Ошибка загрузки')}</span>
        </div>
      )}
      {!isLoading && !isError && (data?.length ?? 0) === 0 && (
        <p className="text-muted-foreground">Категорий нет</p>
      )}
      {!isLoading && !isError && (data?.length ?? 0) > 0 && (
        <div className="space-y-3">
          {data!.map((c) => (
            <Card key={c.id} className="p-4 flex items-center justify-between gap-4">
              <div>
                <div className="font-medium">{c.name}</div>
                <div className="text-sm text-muted-foreground">
                  {c.slug} · {new Date(c.created_at).toLocaleString()}
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="rounded-xl" onClick={() => openEdit(c)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="sm" className="rounded-xl" onClick={() => handleDelete(c)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}