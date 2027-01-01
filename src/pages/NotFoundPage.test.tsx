import { describe, expect, it } from 'vitest'
import { createRoot } from 'react-dom/client'
import { act } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { NotFoundPage } from './NotFoundPage'

function renderNotFound(initialPath: string) {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)

  act(() => {
    root.render(
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/" element={<div>Home page</div>} />
          <Route path="*" element={<NotFoundPage />} />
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

describe('NotFoundPage', () => {
  it('отображает страницу не найдена на неизвестном URL', () => {
    const { container, unmount } = renderNotFound('/unknown-page')

    expect(container.textContent).toContain('Страница не найдена')
    expect(container.textContent).toContain('На главную')

    unmount()
  })

  it('переход на главную работает', () => {
    const { container, unmount } = renderNotFound('/unknown-page')

    const link = container.querySelector('a[href="/"]') as HTMLAnchorElement | null
    expect(link).not.toBeNull()

    act(() => {
      link?.click()
    })

    expect(container.textContent).toContain('Home page')

    unmount()
  })
})
