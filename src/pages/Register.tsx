import { Link } from 'react-router-dom'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

export function Register() {
  return (
    <div className="flex flex-col gap-4 p-6 max-w-sm mx-auto">
      <h1 className="text-2xl font-bold">Регистрация</h1>
      <form className="flex flex-col gap-3">
        <Input type="text" placeholder="Имя" />
        <Input type="email" placeholder="Email" />
        <Input type="password" placeholder="Пароль" />
        <Button type="submit">Зарегистрироваться</Button>
      </form>
      <p className="text-sm text-muted-foreground">
        Уже есть аккаунт?{' '}
        <Link to="/login" className="text-primary hover:underline">
          Войти
        </Link>
      </p>
    </div>
  )
}
