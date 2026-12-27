import { create } from 'zustand'

type Theme = 'light'

type ThemeState = {
  theme: Theme
  setTheme: (theme: Theme) => void
  initTheme: () => void
}

function applyTheme(theme: Theme) {
  document.documentElement.classList.remove('dark')
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: 'light',
  setTheme: (theme) => {
    localStorage.setItem('theme', theme)
    set({ theme })
    applyTheme(theme)
  },
  initTheme: () => {
    const stored = (localStorage.getItem('theme') as Theme | null) ?? 'light'
    set({ theme: stored })
    applyTheme(stored)
  },
}))
