export type User = {
  id: number
  email: string
  name: string
  is_active: boolean
  is_superuser: boolean
  created_at: string
  avatar_url?: string | null
}
