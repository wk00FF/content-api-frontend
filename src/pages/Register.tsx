import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { login, register, getMe } from '@/api/auth'
import { useAuthStore } from '@/store/auth'
import { setTokens, clearTokens } from '@/lib/tokens'
import { getApiErrorMessage } from '@/lib/errors'
import { getAuthGeneration, incrementAuthGeneration } from '@/lib/authGeneration'
import { Sparkles, Mail, Lock, User } from 'lucide-react'

export function Register() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [emailError, setEmailError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const setAuth = useAuthStore((state) => state.setAuth)
  const submitLock = useRef(false)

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

    if (submitLock.current) return
    submitLock.current = true
    setLoading(true)

    const generation = getAuthGeneration()

    try {
      await register({ name, email, password })
      if (generation !== getAuthGeneration()) return

      const tokenResponse = await login({ email, password })
      if (generation !== getAuthGeneration()) return

      incrementAuthGeneration()
      const newGeneration = getAuthGeneration()
      setTokens({
        access: tokenResponse.access_token,
        refresh: tokenResponse.refresh_token,
      })

      let user
      try {
        user = await getMe()
      } catch (getMeError) {
        if (newGeneration === getAuthGeneration()) {
          clearTokens()
        }
        throw getMeError
      }
      if (newGeneration !== getAuthGeneration()) return

      setAuth(user, {
        access: tokenResponse.access_token,
        refresh: tokenResponse.refresh_token,
      })
      navigate('/')
      toast.success('Регистрация выполнена')
    } catch (error: unknown) {
      if (generation === getAuthGeneration()) {
        toast.error(getApiErrorMessage(error, 'Ошибка регистрации'))
      }
    } finally {
      submitLock.current = false
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4 py-12 animate-fade-in">
      <Card className="w-full max-w-md rounded-2xl border border-border bg-card p-2">
        <CardHeader className="text-center space-y-3 pt-8">
          <div className="flex justify-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Sparkles className="h-6 w-6" />
            </span>
          </div>
          <CardTitle className="text-2xl font-bold">Регистрация</CardTitle>
          <p className="text-sm text-muted-foreground">Создайте новый аккаунт</p>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 px-6 pb-8">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Имя</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Ваше имя"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="pl-10 rounded-lg"
                />
              </div>
            </div>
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
                  className="pl-10 rounded-lg"
                />
              </div>
              {emailError && (
                <span className="text-sm text-destructive">{emailError}</span>
              )}
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Пароль</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="password"
                  placeholder="Мин. 8 символов"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="pl-10 rounded-lg"
                />
              </div>
              {passwordError && (
                <span className="text-sm text-destructive">{passwordError}</span>
              )}
            </div>
            <Button type="submit" className="w-full rounded-lg" disabled={loading}>
              {loading ? 'Регистрация...' : 'Зарегистрироваться'}
            </Button>
          </form>
          <p className="text-sm text-muted-foreground text-center">
            Уже есть аккаунт?{' '}
            <Link to="/login" className="text-primary hover:underline transition-colors">
              Войти
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
