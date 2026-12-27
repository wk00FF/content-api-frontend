import { create } from 'zustand'

type Theme = 'light'

type ThemeState = {
  theme: Theme
  setTheme: (theme: Theme) => void
  initTheme: () => void
}

function applyTheme() {
  document.documentElement.classList.remove('dark')
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: 'light',
  setTheme: (theme) => {
    localStorage.setItem('theme', theme)
    set({ theme })
    applyTheme()
  },
  initTheme: () => {
    const stored = (localStorage.getItem('theme') as Theme | null) ?? 'light'
    set({ theme: stored })
    applyTheme()
  },
}))
