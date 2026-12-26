import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { login, register, getMe } from '@/api/auth'
import { useAuthStore } from '@/store/auth'
import { setTokens } from '@/lib/tokens'
import { getApiErrorMessage } from '@/lib/errors'
import { Sparkles } from 'lucide-react'

export function Register() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [emailError, setEmailError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const setAuth = useAuthStore((state) => state.setAuth)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setEmailError('')
    setPasswordError('')

    let hasError = false

    if (!email.trim()) {
      setEmailError('Email обязателен')
      hasError = true
    }

    if (!password || password.length < 8) {
      setPasswordError('Пароль должен быть не менее 8 символов')
      hasError = true
    }

    if (hasError) return

    setLoading(true)

    try {
      await register({ name, email, password })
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
      toast.success('Регистрация выполнена')
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Ошибка регистрации'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4 bg-gradient-to-br from-background via-background to-accent/20">
      <Card className="w-full max-w-sm rounded-xl border-border shadow-lg p-6">
        <CardHeader className="text-center space-y-2">
          <div className="flex justify-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Sparkles className="h-5 w-5" />
            </span>
          </div>
          <CardTitle className="text-2xl font-bold">Регистрация</CardTitle>
          <p className="text-sm text-muted-foreground">Создайте новый аккаунт</p>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <div className="space-y-1">
              <label className="text-sm font-medium">Имя</label>
              <Input
                type="text"
                placeholder="Ваше имя"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Email</label>
              <Input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              {emailError && (
                <span className="text-sm text-destructive">{emailError}</span>
              )}
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Пароль</label>
              <Input
                type="password"
                placeholder="Мин. 8 символов"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              {passwordError && (
                <span className="text-sm text-destructive">{passwordError}</span>
              )}
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Регистрация...' : 'Зарегистрироваться'}
            </Button>
          </form>
          <p className="text-sm text-muted-foreground text-center">
            Уже есть аккаунт?{' '}
            <Link to="/login" className="text-primary hover:underline">
              Войти
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
