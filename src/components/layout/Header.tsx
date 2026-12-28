import { Link, useLocation } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/hooks/useAuth'
import { useModalStore } from '@/store/modal'

export function Header() {
  const { user, isAuthenticated, logout } = useAuth()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2.5 text-lg font-bold">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <span className="text-sm font-bold">CA</span>
            </span>
            <span className="text-foreground font-bold">Content API</span>
          </Link>
          <nav className="hidden md:flex items-center gap-1">
            <Link
              to="/"
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                location.pathname === '/'
                  ? 'text-primary font-medium'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Статьи
            </Link>
            {isAuthenticated && user?.is_superuser && (
              <Link
                to="/admin/categories"
                className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                  location.pathname.startsWith('/admin')
                    ? 'text-primary font-medium'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Админка
              </Link>
            )}
            {isAuthenticated && (
              <Button
                size="sm"
                className="rounded-lg"
                onClick={() =>
                  useModalStore.getState().push('articleForm', { initial: null })
                }
              >
                Написать статью
              </Button>
            )}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          {!isAuthenticated ? (
            <div className="hidden sm:flex items-center gap-2">
              <Link to="/login">
                <Button variant="ghost" size="sm" className="rounded-lg">
                  Войти
                </Button>
              </Link>
              <Link to="/register">
                <Button size="sm" className="rounded-lg">
                  Регистрация
                </Button>
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="hidden sm:block text-sm font-medium">
                {user?.name}
              </span>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="bg-primary/15 text-primary text-xs">
                        {user?.name?.[0]?.toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="rounded-xl">
                  <DropdownMenuItem onClick={logout} className="rounded-lg">
                    Выйти
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="md:hidden rounded-lg"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>
          {mobileOpen && (
        <div className="md:hidden border-t border-border px-4 py-3">
          <nav className="flex flex-col gap-1">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className={`px-3 py-2 rounded-lg text-sm transition-colors ${
                location.pathname === '/' ? 'text-foreground font-medium' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Статьи
            </Link>
            {isAuthenticated && (
              <Button
                onClick={() => {
                  useModalStore.getState().push('articleForm', { initial: null })
                  setMobileOpen(false)
                }}
                className="w-full px-3 py-2 rounded-lg text-sm text-primary hover:bg-muted transition-colors"
              >
                Написать статью
              </Button>
            )}
            {!isAuthenticated && (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground transition-colors">
                  Войти
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg text-sm text-primary font-medium">
                  Регистрация
                </Link>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  )
}
