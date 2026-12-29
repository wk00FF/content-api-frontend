import { cn } from '@/lib/utils'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'

export interface UserAvatarProps {
  user: { username: string; avatar_url?: string | null }
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

// Базовый URL бэкенда - берётся из .env или по умолчанию
const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1"

const sizeClasses = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-16 w-16 text-base',
}

export function UserAvatar({ user, size = 'md', className }: UserAvatarProps) {
  // Формируем полный URL для аватара
  // Убираем '/api/v1' из базового URL и добавляем к нему относительный путь аватара
  const avatarUrl = user.avatar_url
    ? `${API_BASE_URL.replace('/api/v1', '')}${user.avatar_url}`
    : null

  return (
    <Avatar className={cn(sizeClasses[size], className)}>
      {avatarUrl && <AvatarImage src={avatarUrl} alt={user.username} />}
      <AvatarFallback>{user.username?.charAt(0).toUpperCase()}</AvatarFallback>
    </Avatar>
  )
}

