import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { Mail, Lock } from 'lucide-react'
import { login, getMe } from '@/api/auth'
import { useAuthStore } from '@/store/auth'
import { setTokens, clearTokens } from '@/lib/tokens'
import { getApiErrorMessage } from '@/lib/errors'
import { useModalStore } from '@/store/modal'
import { getAuthGeneration, incrementAuthGeneration } from '@/lib/authGeneration'
import { DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

export function LoginModal() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const pop = useModalStore((state) => state.pop)
  const push = useModalStore((state) => state.push)
  const setAuth = useAuthStore((state) => state.setAuth)
  const submitLock = useRef(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (submitLock.current) return
    submitLock.current = true
    setLoading(true)

    let generation = getAuthGeneration()

    try {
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
      toast.success('Вход выполнен')
    } catch (error: unknown) {
      if (generation === getAuthGeneration()) {
        toast.error(getApiErrorMessage(error, 'Ошибка входа'))
      }
    } finally {
      submitLock.current = false
      setLoading(false)
    }
  }

  return (
    <>
      <DialogTitle>Вход</DialogTitle>
      <DialogDescription>Войдите в свой аккаунт</DialogDescription>
      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="login-email">
            Email
          </label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="login-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="pl-10 rounded-lg"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="login-password">
            Пароль
          </label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="login-password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="pl-10 rounded-lg"
            />
          </div>
        </div>
        <Button type="submit" className="w-full rounded-lg" disabled={loading}>
          {loading ? 'Вход...' : 'Войти'}
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-muted-foreground">
        Нет аккаунта?{' '}
        <button
          type="button"
          onClick={() => {
            pop()
            push('register')
          }}
          className="font-medium text-primary transition-colors hover:underline"
        >
          Зарегистрироваться
        </button>
      </p>
    </>
  )
}