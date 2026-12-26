import { Heart } from 'lucide-react'

interface LikeButtonProps {
  likesCount: number
  isLiked: boolean
  onToggle: () => void
  disabled?: boolean
}

export function LikeButton({
  likesCount,
  isLiked,
  onToggle,
  disabled = false,
}: LikeButtonProps) {
  return (
    <button
      type="button"
      onClick={disabled ? undefined : onToggle}
      disabled={disabled}
      className="flex items-center gap-1 text-sm text-muted-foreground disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <Heart
        className={`h-4 w-4 transition-colors duration-200 ${isLiked ? 'text-destructive' : ''}`}
        fill={isLiked ? 'currentColor' : 'none'}
      />
      <span>{likesCount}</span>
    </button>
  )
}