import { lazy, Suspense, useEffect } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from '@/components/ui/sonner'
import { Header } from '@/components/layout/Header'
import { ModalHost } from '@/components/layout/ModalHost'
import { AdminRoute } from '@/components/layout/AdminRoute'

import { useAuthStore } from '@/store/auth'
import { queryClient } from '@/lib/queryClient'

const Home = lazy(() => import('@/pages/Home').then((m) => ({ default: m.Home })))
const Login = lazy(() => import('@/pages/Login').then((m) => ({ default: m.Login })))
const Register = lazy(() => import('@/pages/Register').then((m) => ({ default: m.Register })))
const ArticlePage = lazy(() => import('@/pages/ArticlePage').then((m) => ({ default: m.ArticlePage })))
const ArticleEditorPage = lazy(() => import('@/pages/ArticleEditorPage').then((m) => ({ default: m.ArticleEditorPage })))
const CategoriesAdmin = lazy(() => import('@/pages/admin/CategoriesAdmin').then((m) => ({ default: m.CategoriesAdmin })))
const TagsAdmin = lazy(() => import('@/pages/admin/TagsAdmin').then((m) => ({ default: m.TagsAdmin })))
const UsersAdmin = lazy(() => import('@/pages/admin/UsersAdmin').then((m) => ({ default: m.UsersAdmin })))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })))

function PageFallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground" />
      <span className="sr-only">Загрузка...</span>
    </div>
  )
}

export function App() {
  useEffect(() => {
    useAuthStore.getState().init()
  }, [])

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Header />
        <main className="min-h-[calc(100vh-3.5rem)]">
          <Suspense fallback={<PageFallback />}>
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
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </main>
        <Toaster />
        <ModalHost />
      </BrowserRouter>
    </QueryClientProvider>
  )
}
