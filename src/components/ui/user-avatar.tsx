import { cn } from '@/lib/utils'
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
  return (
    <Avatar className={cn(sizeClasses[size], className)}>
      <AvatarImage src={user.avatar_url ?? undefined} />
      <AvatarFallback>{user.username?.charAt(0).toUpperCase()}</AvatarFallback>
    </Avatar>
  )
}

