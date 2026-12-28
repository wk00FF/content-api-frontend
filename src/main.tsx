import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from '@/components/layout/App'
import { useThemeStore } from '@/store/theme'

import '@blocknote/shadcn/style.css'
import '@blocknote/core/fonts/inter.css'

useThemeStore.getState().initTheme()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

