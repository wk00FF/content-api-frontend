import { Link } from 'react-router-dom'
import { useUsersAdmin } from '@/hooks/useAdmin'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { AlertCircle, Trash2 } from 'lucide-react'
import { getApiErrorMessage } from '@/lib/errors'
import type { User } from '@/types'

function AdminTabs() {
  return (
    <nav className="flex gap-2 mb-6">
      <Link to="/admin/categories" className="px-3 py-1.5 rounded-lg text-sm text-muted-foreground hover:text-foreground">
        Категории
      </Link>
      <Link to="/admin/tags" className="px-3 py-1.5 rounded-lg text-sm text-muted-foreground hover:text-foreground">
        Теги
      </Link>
      <Link to="/admin/users" className="px-3 py-1.5 rounded-lg text-sm font-medium text-foreground">
        Пользователи
      </Link>
    </nav>
  )
}

export function UsersAdmin() {
  const { data, isLoading, isError, error, remove } = useUsersAdmin()
  const { user: me } = useAuth()

  const handleDelete = (u: User) => {
    if (window.confirm(`Удалить пользователя «${u.name}» (${u.email})?`)) {
      remove.mutate(u.id)
    }
  }

  return (
    <div className="container-page py-10 space-y-6">
      <AdminTabs />
      <h1 className="text-2xl font-bold">Пользователи</h1>

      {isLoading && (<div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}</div>)}
      {isError && (<div className="flex items-center gap-2 text-destructive bg-destructive/10 rounded-xl p-4"><AlertCircle className="h-5 w-5" /><span>{getApiErrorMessage(error, 'Ошибка загрузки')}</span></div>)}
      {!isLoading && !isError && (data?.length ?? 0) === 0 && (<p className="text-muted-foreground">Пользователей нет</p>)}
      {!isLoading && !isError && (data?.length ?? 0) > 0 && (
        <div className="space-y-3">
          {data!.map((u) => {
            const disabled = u.id === me?.id || u.is_superuser
            return (
              <Card key={u.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-medium">{u.name}</div>
                  <div className="text-sm text-muted-foreground">{u.email}</div>
                  <div className="text-xs text-muted-foreground">
                    {u.is_active ? 'активен' : 'неактивен'} · {u.is_superuser ? 'админ' : 'пользователь'} · {new Date(u.created_at).toLocaleString()}
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-xl"
                  disabled={disabled}
                  onClick={() => handleDelete(u)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}