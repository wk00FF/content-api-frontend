import { cn } from '@/lib/utils'
import { resolveMediaUrl } from '@/lib/media'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'

export interface UserAvatarProps {
  user: { username: string; avatar_url?: string | null }
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const sizeClasses = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-16 w-16 text-base',
}

export function UserAvatar({ user, size = 'md', className }: UserAvatarProps) {
  const avatarUrl = resolveMediaUrl(user.avatar_url)

  return (
    <Avatar className={cn(sizeClasses[size], className)}>
      {avatarUrl && <AvatarImage src={avatarUrl} alt={user.username} />}
      <AvatarFallback>{user.username?.charAt(0).toUpperCase()}</AvatarFallback>
    </Avatar>
  )
}
