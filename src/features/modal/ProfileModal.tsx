import { useState } from 'react'
import { toast } from 'sonner'
import { User as UserIcon, Lock } from 'lucide-react'
import { updateMe, changePassword } from '@/api/users'
import { useAuth } from '@/hooks/useAuth'
import { getAccessToken, getRefreshToken } from '@/lib/tokens'
import { getApiErrorMessage } from '@/lib/errors'
import { DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

export function ProfileModal({ props: _props }: { props?: Record<string, unknown> }) {
  void _props
  const { user, setAuth } = useAuth()

  // Section 1
  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [savingProfile, setSavingProfile] = useState(false)

  // Section 2
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !email.trim()) {
      toast.error('Имя и email обязательны')
      return
    }
    setSavingProfile(true)
    try {
      const updated = await updateMe({ name: name.trim(), email: email.trim() })
      const access = getAccessToken()
      const refresh = getRefreshToken()
      if (access && refresh) {
        setAuth(updated, { access, refresh })
      }
      toast.success('Профиль обновлён')
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Ошибка обновления профиля'))
    } finally {
      setSavingProfile(false)
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault()
    if (newPassword.length < 8) {
      toast.error('Новый пароль должен быть не короче 8 символов')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('Пароли не совпадают')
      return
    }
    setChangingPassword(true)
    try {
      await changePassword({ old_password: oldPassword, new_password: newPassword })
      toast.success('Пароль изменён')
      setOldPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Ошибка смены пароля'))
    } finally {
      setChangingPassword(false)
    }
  }

  return (
    <>
      <DialogTitle>Профиль</DialogTitle>
      <DialogDescription>Измените имя, email или пароль</DialogDescription>

      <form onSubmit={handleSaveProfile} className="mt-4 flex flex-col gap-4">
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="profile-name">
            Имя
          </label>
          <div className="relative">
            <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="pl-10 rounded-lg"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="profile-email">
            Email
          </label>
          <div className="relative">
            <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="profile-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="pl-10 rounded-lg"
            />
          </div>
        </div>
        <Button type="submit" className="w-full rounded-lg" disabled={savingProfile}>
          {savingProfile ? 'Сохранение...' : 'Сохранить'}
        </Button>
      </form>

      <div className="my-4 border-t border-border" />

      <form onSubmit={handleChangePassword} className="flex flex-col gap-4">
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="profile-old-password">
            Старый пароль
          </label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="profile-old-password"
              type="password"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              className="pl-10 rounded-lg"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="profile-new-password">
            Новый пароль
          </label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="profile-new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="pl-10 rounded-lg"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="profile-confirm-password">
            Подтвердите пароль
          </label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="profile-confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="pl-10 rounded-lg"
            />
          </div>
        </div>
        <Button type="submit" className="w-full rounded-lg" disabled={changingPassword}>
          {changingPassword ? 'Смена...' : 'Сменить пароль'}
        </Button>
      </form>
    </>
  )
}
