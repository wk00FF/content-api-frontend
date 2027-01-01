import { useState, useRef } from 'react'
import { toast } from 'sonner'
import { User as UserIcon, Lock, Upload, Mail } from 'lucide-react'
import { Loader2 } from 'lucide-react'
import { updateMe, changePassword, uploadAvatar } from '@/api/users'
import { useAuth } from '@/hooks/useAuth'
import { useAuthStore } from '@/store/auth'
import { UserAvatar } from '@/components/ui/user-avatar'
import { getAccessToken, getRefreshToken } from '@/lib/tokens'
import { getAuthGeneration } from '@/lib/authGeneration'
import { getApiErrorMessage } from '@/lib/errors'
import { DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

export function ProfileModal({ props: _props }: { props?: Record<string, unknown> }) {
  void _props
  const { user, setAuth } = useAuth()
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const profileSubmitLock = useRef(false)
  const passwordSubmitLock = useRef(false)

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      toast.error('Допустимые форматы: PNG, JPEG, WebP')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Размер файла должен быть не более 2 МБ')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }
    const generation = getAuthGeneration()
    setUploadingAvatar(true)
    try {
      const updatedUser = await uploadAvatar(file)
      if (generation !== getAuthGeneration()) return
      useAuthStore.getState().setUser(updatedUser)
      toast.success('Аватар обновлён')
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Ошибка загрузки аватара'))
    } finally {
      setUploadingAvatar(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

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
    if (profileSubmitLock.current) return
    if (!name.trim() || !email.trim()) {
      toast.error('Имя и email обязательны')
      return
    }
    profileSubmitLock.current = true
    const generation = getAuthGeneration()
    setSavingProfile(true)
    try {
      const updated = await updateMe({ name: name.trim(), email: email.trim() })
      if (generation !== getAuthGeneration()) return
      const access = getAccessToken()
      const refresh = getRefreshToken()
      if (access && refresh) {
        setAuth(updated, { access, refresh })
      }
      toast.success('Профиль обновлён')
    } catch (error: unknown) {
      if (generation === getAuthGeneration()) {
        toast.error(getApiErrorMessage(error, 'Ошибка обновления профиля'))
      }
    } finally {
      profileSubmitLock.current = false
      setSavingProfile(false)
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault()
    if (passwordSubmitLock.current) return
    if (newPassword.length < 8) {
      toast.error('Новый пароль должен быть не короче 8 символов')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('Пароли не совпадают')
      return
    }
    passwordSubmitLock.current = true
    const generation = getAuthGeneration()
    setChangingPassword(true)
    try {
      await changePassword({ old_password: oldPassword, new_password: newPassword })
      if (generation !== getAuthGeneration()) return
      toast.success('Пароль изменён')
      setOldPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (error: unknown) {
      if (generation === getAuthGeneration()) {
        toast.error(getApiErrorMessage(error, 'Ошибка смены пароля'))
      }
    } finally {
      passwordSubmitLock.current = false
      setChangingPassword(false)
    }
  }

  return (
    <>
      <DialogTitle>Профиль</DialogTitle>
      <DialogDescription>Измените имя, email или пароль</DialogDescription>

      <div className="mt-4 flex flex-col items-center gap-3">
        <div className="relative cursor-pointer" onClick={() => fileInputRef.current?.click()}>
          <UserAvatar user={user ? { username: user.name, avatar_url: user.avatar_url } : { username: '' }} size="lg" />
          {uploadingAvatar && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full">
              <Loader2 className="h-6 w-6 animate-spin text-white" />
            </div>
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={handleAvatarChange}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadingAvatar}
        >
          <Upload className="h-4 w-4 mr-2" />
          Загрузить новый
        </Button>
      </div>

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
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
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
