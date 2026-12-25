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
    <Card className="w-full max-w-sm mx-auto">
      <CardHeader className="text-center">
        <CardTitle>Регистрация</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <Input
            type="text"
            placeholder="Имя"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          {emailError && (
            <span className="text-sm text-destructive">{emailError}</span>
          )}
          <Input
            type="password"
            placeholder="Пароль (мин. 8 символов)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {passwordError && (
            <span className="text-sm text-destructive">{passwordError}</span>
          )}
          <Button type="submit" disabled={loading}>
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
  )
}
