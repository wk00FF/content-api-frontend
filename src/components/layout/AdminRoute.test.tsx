import { describe, expect, it, beforeEach, afterEach } from 'vitest'
import { createRoot } from 'react-dom/client'
import { act } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AdminRoute } from './AdminRoute'
import { useAuthStore } from '@/store/auth'

function resetStore() {
  useAuthStore.getState().logout()
}

function renderRoute(initialPath: string) {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)

  act(() => {
    root.render(
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route element={<AdminRoute />}>
            <Route path="/admin/users" element={<div>Admin page</div>} />
          </Route>
          <Route path="/" element={<div>Home page</div>} />
        </Routes>
      </MemoryRouter>,
    )
  })

  return {
    container,
    root,
    unmount: () => {
      root.unmount()
      container.remove()
    },
  }
}

describe('AdminRoute: инициализация авторизации', () => {
  beforeEach(() => {
    resetStore()
  })

  afterEach(() => {
    resetStore()
  })

  it('показывает загрузку до init', () => {
    useAuthStore.setState({ isInitialized: false, isAuthenticated: false, user: null })

    const { container, unmount } = renderRoute('/admin/users')

    expect(container.querySelector('.animate-pulse')).not.toBeNull()
    expect(container.textContent).not.toContain('Admin page')
    expect(container.textContent).not.toContain('Home page')

    unmount()
  })

  it('после init неавторизованный пользователь перенаправляется на /', () => {
    useAuthStore.setState({ isInitialized: true, isAuthenticated: false, user: null })

    const { container, unmount } = renderRoute('/admin/users')

    expect(container.textContent).toContain('Home page')
    expect(container.textContent).not.toContain('Admin page')

    unmount()
  })

  it('после init обычный пользователь перенаправляется на /', () => {
    useAuthStore.setState({
      isInitialized: true,
      isAuthenticated: true,
      user: { id: 1, email: 'user@example.com', name: 'User', is_active: true, is_superuser: false, created_at: '' },
    })

    const { container, unmount } = renderRoute('/admin/users')

    expect(container.textContent).toContain('Home page')
    expect(container.textContent).not.toContain('Admin page')

    unmount()
  })

  it('после init суперпользователь видит админку', () => {
    useAuthStore.setState({
      isInitialized: true,
      isAuthenticated: true,
      user: { id: 1, email: 'admin@example.com', name: 'Admin', is_active: true, is_superuser: true, created_at: '' },
    })

    const { container, unmount } = renderRoute('/admin/users')

    expect(container.textContent).toContain('Admin page')
    expect(container.textContent).not.toContain('Home page')

    unmount()
  })
})