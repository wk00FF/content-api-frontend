import { Link, useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'

const tabs = [
  { label: 'Категории', to: '/admin/categories' },
  { label: 'Теги', to: '/admin/tags' },
  { label: 'Пользователи', to: '/admin/users' },
]

export function AdminTabs() {
  const { pathname } = useLocation()
  return (
    <nav className="inline-flex rounded-lg border border-border bg-muted/40 p-1 gap-1 mb-6">
      {tabs.map((t) => {
        const active = pathname === t.to
        return (
          <Link
            key={t.to}
            to={t.to}
            className={cn(
              'px-3 py-1.5 rounded-md text-sm transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              active
                ? 'bg-primary text-primary-foreground font-medium shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-primary/10',
            )}
          >
            {t.label}
          </Link>
        )
      })}
    </nav>
  )
}

export default AdminTabs
