import { useEffect } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from '@/components/ui/sonner'
import { Header } from '@/components/layout/Header'
import { ModalHost } from '@/components/layout/ModalHost'
import { Home } from '@/pages/Home'
import { Login } from '@/pages/Login'
import { Register } from '@/pages/Register'
import { ArticlePage } from '@/pages/ArticlePage'
import { ArticleEditorPage } from '@/pages/ArticleEditorPage'
import { AdminRoute } from '@/components/layout/AdminRoute'
import { CategoriesAdmin } from '@/pages/admin/CategoriesAdmin'
import { TagsAdmin } from '@/pages/admin/TagsAdmin'
import { UsersAdmin } from '@/pages/admin/UsersAdmin'

import { useAuthStore } from '@/store/auth'

const queryClient = new QueryClient()

export function App() {
  useEffect(() => {
    useAuthStore.getState().init()
  }, [])

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Header />
        <main className="min-h-[calc(100vh-3.5rem)]">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/articles/new" element={<ArticleEditorPage />} />
          <Route path="/articles/:id/edit" element={<ArticleEditorPage />} />
          <Route path="/articles/:id" element={<ArticlePage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<AdminRoute />}>
            <Route path="/admin/categories" element={<CategoriesAdmin />} />
            <Route path="/admin/tags" element={<TagsAdmin />} />
            <Route path="/admin/users" element={<UsersAdmin />} />
          </Route>
        </Routes>
        </main>
        <Toaster />
        <ModalHost />
      </BrowserRouter>
    </QueryClientProvider>
  )
}
