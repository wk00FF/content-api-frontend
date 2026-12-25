import { Link } from 'react-router-dom'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

export function Login() {
  return (
    <div className="flex flex-col gap-4 p-6 max-w-sm mx-auto">
      <h1 className="text-2xl font-bold">Вход</h1>
      <form className="flex flex-col gap-3">
        <Input type="email" placeholder="Email" />
        <Input type="password" placeholder="Пароль" />
        <Button type="submit">Войти</Button>
      </form>
      <p className="text-sm text-muted-foreground">
        Нет аккаунта?{' '}
        <Link to="/register" className="text-primary hover:underline">
          Зарегистрироваться
        </Link>
      </p>
    </div>
  )
}
