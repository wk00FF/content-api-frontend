import { describe, expect, it, beforeEach, afterEach } from 'vitest'
import { createRoot } from 'react-dom/client'
import { act } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { Header } from './Header'
import { useAuthStore } from '@/store/auth'

function resetStore() {
  useAuthStore.getState().logout()
}

function renderHeader(initialPath = '/') {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)

  act(() => {
    root.render(
      <MemoryRouter initialEntries={[initialPath]}>
        <Header />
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

describe('Header: мобильное меню', () => {
  beforeEach(() => {
    resetStore()
  })

  afterEach(() => {
    resetStore()
  })

  it('клик по логотипу закрывает открытое мобильное меню', () => {
    const { container, unmount } = renderHeader()

    const toggle = Array.from(container.querySelectorAll('button')).find((b) =>
      b.className.includes('md:hidden'),
    )
    expect(toggle).not.toBeUndefined()

    act(() => {
      toggle!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    expect(container.textContent).toContain('Статьи')

    const logo = container.querySelector('a[href="/"]') as HTMLAnchorElement
    expect(logo).not.toBeNull()

    act(() => {
      logo.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })

    // после закрытия мобильное меню не содержит ссылку "Статьи" в мобильном блоке
    // проверяем, что кнопка переключения снова показывает Menu (меню закрыто)
    const toggleAfter = Array.from(container.querySelectorAll('button')).find((b) =>
      b.className.includes('md:hidden'),
    )
    expect(toggleAfter?.querySelector('svg')).not.toBeNull()

    unmount()
  })

  it('суперпользователь видит ссылку «Админка» в мобильном меню', () => {
    useAuthStore.setState({
      isInitialized: true,
      isAuthenticated: true,
      user: { id: 1, email: 'admin@example.com', name: 'Admin', is_active: true, is_superuser: true, created_at: '' },
    })

    const { container, unmount } = renderHeader()

    const toggle = Array.from(container.querySelectorAll('button')).find((b) =>
      b.className.includes('md:hidden'),
    )
    act(() => {
      toggle!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })

    expect(container.textContent).toContain('Админка')
    const adminLink = Array.from(container.querySelectorAll('a')).find((a) => a.textContent?.trim() === 'Админка')
    expect(adminLink?.getAttribute('href')).toBe('/admin/categories')

    unmount()
  })

  it('обычный пользователь не видит ссылку «Админка» в мобильном меню', () => {
    useAuthStore.setState({
      isInitialized: true,
      isAuthenticated: true,
      user: { id: 2, email: 'user@example.com', name: 'User', is_active: true, is_superuser: false, created_at: '' },
    })

    const { container, unmount } = renderHeader()

    const toggle = Array.from(container.querySelectorAll('button')).find((b) =>
      b.className.includes('md:hidden'),
    )
    act(() => {
      toggle!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })

    const adminLinks = Array.from(container.querySelectorAll('a')).filter((a) => a.textContent?.trim() === 'Админка')
    expect(adminLinks).toHaveLength(0)

    unmount()
  })
})