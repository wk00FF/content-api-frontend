import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/errors'
import {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '@/api/categories'
import { listTags, createTag, updateTag, deleteTag } from '@/api/tags'
import { listUsers, deleteUser } from '@/api/users'
import type { Category, Tag } from '@/types/article'
import type { User } from '@/types'
import type { Page } from '@/types/pagination'

export function useCategoriesAdmin() {
  const queryClient = useQueryClient()
  const query = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: listCategories,
  })

  const create = useMutation({
    mutationFn: createCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      toast.success('Категория создана')
    },
    onError: (error) => toast.error(getApiErrorMessage(error, 'Не удалось создать категорию')),
  })

  const update = useMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) => updateCategory(id, name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      queryClient.invalidateQueries({ queryKey: ['articles'] })
      queryClient.invalidateQueries({ queryKey: ['article'] })
      toast.success('Категория обновлена')
    },
    onError: (error) => toast.error(getApiErrorMessage(error, 'Не удалось обновить категорию')),
  })

  const remove = useMutation({
    mutationFn: deleteCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      queryClient.invalidateQueries({ queryKey: ['articles'] })
      queryClient.invalidateQueries({ queryKey: ['article'] })
      toast.success('Категория удалена')
    },
    onError: (error) => toast.error(getApiErrorMessage(error, 'Не удалось удалить категорию')),
  })

  return { ...query, create, update, remove }
}

export function useTagsAdmin() {
  const queryClient = useQueryClient()
  const query = useQuery<Tag[]>({
    queryKey: ['tags'],
    queryFn: listTags,
  })

  const create = useMutation({
    mutationFn: createTag,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tags'] })
      toast.success('Тег создан')
    },
    onError: (error) => toast.error(getApiErrorMessage(error, 'Не удалось создать тег')),
  })

  const update = useMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) => updateTag(id, name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tags'] })
      queryClient.invalidateQueries({ queryKey: ['articles'] })
      queryClient.invalidateQueries({ queryKey: ['article'] })
      toast.success('Тег обновлён')
    },
    onError: (error) => toast.error(getApiErrorMessage(error, 'Не удалось обновить тег')),
  })

  const remove = useMutation({
    mutationFn: deleteTag,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tags'] })
      queryClient.invalidateQueries({ queryKey: ['articles'] })
      queryClient.invalidateQueries({ queryKey: ['article'] })
      toast.success('Тег удалён')
    },
    onError: (error) => toast.error(getApiErrorMessage(error, 'Не удалось удалить тег')),
  })

  return { ...query, create, update, remove }
}

export function useUsersAdmin() {
  const queryClient = useQueryClient()
  const query = useQuery<Page<User>>({
    queryKey: ['users'],
    queryFn: listUsers,
  })

  const remove = useMutation({
    mutationFn: deleteUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      toast.success('Пользователь удалён')
    },
    onError: (error) => toast.error(getApiErrorMessage(error, 'Не удалось удалить пользователя')),
  })

  return { ...query, remove }
}
