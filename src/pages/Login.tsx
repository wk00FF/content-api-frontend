import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { login, getMe } from '@/api/auth'
import { useAuthStore } from '@/store/auth'
import { setTokens } from '@/lib/tokens'
import { getApiErrorMessage } from '@/lib/errors'
import { Sparkles, Mail, Lock } from 'lucide-react'

export function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const setAuth = useAuthStore((state) => state.setAuth)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    try {
      const tokenResponse = await login({ email, password })
      setTokens({
        access: tokenResponse.access_token,
        refresh: tokenResponse.refresh_token,
      })
      const user = await getMe()
      setAuth(user, {
        access: tokenResponse.access_token,
        refresh: tokenResponse.refresh_token,
      })
      navigate('/')
      toast.success('Вход выполнен')
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Ошибка входа'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4 py-12">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(124,58,237,0.15),transparent_60%)]" />
      <Card className="w-full max-w-md rounded-3xl border border-border/60 bg-card/80 backdrop-blur-xl shadow-2xl shadow-primary/10 p-2">
        <CardHeader className="text-center space-y-3 pt-8">
          <div className="flex justify-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl gradient-bg text-white shadow-lg shadow-primary/30">
              <Sparkles className="h-6 w-6" />
            </span>
          </div>
          <CardTitle className="text-2xl font-bold gradient-text">Вход</CardTitle>
          <p className="text-sm text-muted-foreground">Войдите в свой аккаунт</p>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 px-6 pb-8">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="pl-10 rounded-xl"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Пароль</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="pl-10 rounded-xl"
                />
              </div>
            </div>
            <Button type="submit" className="w-full rounded-xl gradient-bg border-0 shadow-md shadow-primary/20" disabled={loading}>
              {loading ? 'Вход...' : 'Войти'}
            </Button>
          </form>
          <p className="text-sm text-muted-foreground text-center">
            Нет аккаунта?{' '}
            <Link to="/register" className="text-primary font-medium hover:underline">
              Зарегистрироваться
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
