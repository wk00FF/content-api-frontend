import { useUsersAdmin } from '@/hooks/useAdmin'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { AlertCircle, Trash2 } from 'lucide-react'
import { getApiErrorMessage } from '@/lib/errors'
import { AdminTabs } from '@/components/layout/AdminTabs'
import { useModalStore } from '@/store/modal'
import type { User } from '@/types'
import { UserAvatar } from '@/components/ui/user-avatar'

export function UsersAdmin() {
  const { data, isLoading, isError, error, remove } = useUsersAdmin()
  const { user: me } = useAuth()

  const handleDelete = (u: User) => {
    useModalStore.getState().push('confirmDelete', {
      title: `Удалить пользователя «${u.name}» (${u.email})?`,
      description: 'Действие необратимо.',
      confirmLabel: 'Удалить',
      onConfirm: () => remove.mutateAsync(u.id),
    })
  }

  return (
    <div className="container-page py-10 space-y-6 animate-fade-in">
      <AdminTabs />
      <h1 className="text-2xl font-bold">Пользователи</h1>

      {isLoading && (<div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}</div>)}
      {isError && (<div className="flex items-center gap-2 text-destructive bg-destructive/10 rounded-xl p-4"><AlertCircle className="h-5 w-5" /><span>{getApiErrorMessage(error, 'Ошибка загрузки')}</span></div>)}
      {!isLoading && !isError && (data?.items?.length ?? 0) === 0 && (<p className="text-muted-foreground">Пользователей нет</p>)}
      {!isLoading && !isError && (data?.items?.length ?? 0) > 0 && (
        <div className="space-y-3">
          {data!.items.map((u) => {
            const disabled = u.id === me?.id || u.is_superuser
            return (
              <Card key={u.id} className="p-4 flex items-center justify-between gap-4 rounded-xl border border-border transition-colors hover:bg-muted/40">
                <div className="flex items-center gap-3">
                  <UserAvatar user={{ username: u.name, avatar_url: u.avatar_url }} size="sm" />
                  <div>
                    <div className="font-medium">{u.name}</div>
                  <div className="text-sm text-muted-foreground">{u.email}</div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={u.is_superuser ? 'rounded-full text-xs px-2 py-0.5 bg-primary/10 text-primary' : 'rounded-full text-xs px-2 py-0.5 bg-muted text-muted-foreground'}>
                      {u.is_superuser ? 'админ' : 'пользователь'}
                    </span>
                    <span className={u.is_active ? 'rounded-full text-xs px-2 py-0.5 bg-primary/10 text-primary' : 'rounded-full text-xs px-2 py-0.5 bg-muted text-muted-foreground'}>
                      {u.is_active ? 'активен' : 'неактивен'}
                    </span>
                    <span className="text-xs text-muted-foreground">{new Date(u.created_at).toLocaleString()}</span>
                  </div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-lg hover:text-destructive"
                  disabled={disabled}
                  aria-label="Удалить"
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
