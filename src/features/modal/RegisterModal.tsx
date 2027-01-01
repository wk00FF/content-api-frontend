import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { Mail, Lock, User } from 'lucide-react'
import { register, login, getMe } from '@/api/auth'
import { useAuthStore } from '@/store/auth'
import { setTokens, clearTokens } from '@/lib/tokens'
import { getApiErrorMessage } from '@/lib/errors'
import { useModalStore } from '@/store/modal'
import { getAuthGeneration, incrementAuthGeneration } from '@/lib/authGeneration'
import { DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

export function RegisterModal() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [emailError, setEmailError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [loading, setLoading] = useState(false)
  const pop = useModalStore((state) => state.pop)
  const push = useModalStore((state) => state.push)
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

    let generation = getAuthGeneration()

    try {
      await register({ name, email, password })
      if (generation !== getAuthGeneration()) return

      const tokenResponse = await login({ email, password })
      if (generation !== getAuthGeneration()) return

      incrementAuthGeneration()
      generation = getAuthGeneration()
      setTokens({
        access: tokenResponse.access_token,
        refresh: tokenResponse.refresh_token,
      })

      let user
      try {
        user = await getMe()
      } catch (getMeError) {
        if (generation === getAuthGeneration()) {
          clearTokens()
        }
        throw getMeError
      }
      if (generation !== getAuthGeneration()) return

      setAuth(user, {
        access: tokenResponse.access_token,
        refresh: tokenResponse.refresh_token,
      })
      pop()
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
    <>
      <DialogTitle>Регистрация</DialogTitle>
      <DialogDescription>Создайте новый аккаунт</DialogDescription>
      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="register-name">
            Имя
          </label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="register-name"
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
          <label className="text-sm font-medium" htmlFor="register-email">
            Email
          </label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="register-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="pl-10 rounded-lg"
            />
          </div>
          {emailError && <span className="text-sm text-destructive">{emailError}</span>}
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="register-password">
            Пароль
          </label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="register-password"
              type="password"
              placeholder="Мин. 8 символов"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="pl-10 rounded-lg"
            />
          </div>
          {passwordError && <span className="text-sm text-destructive">{passwordError}</span>}
        </div>
        <Button type="submit" className="w-full rounded-lg" disabled={loading}>
          {loading ? 'Регистрация...' : 'Зарегистрироваться'}
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-muted-foreground">
        Уже есть аккаунт?{' '}
        <button
          type="button"
          onClick={() => {
            pop()
            push('login')
          }}
          className="font-medium text-primary transition-colors hover:underline"
        >
          Войти
        </button>
      </p>
    </>
  )
}