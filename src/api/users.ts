import { apiClient } from './client'
import type { User } from '@/types'
import type { Page } from '@/types/pagination'

export async function listUsers(): Promise<Page<User>> {
  const { data } = await apiClient.get<Page<User>>('/users/')
  return data
}

export async function getUser(id: number): Promise<User> {
  const { data } = await apiClient.get<User>(`/users/${id}`)
  return data
}

export async function deleteUser(id: number): Promise<void> {
  await apiClient.delete(`/users/${id}`)
}

export async function updateMe(payload: { name?: string; email?: string }): Promise<User> {
  const { data } = await apiClient.put<User>('/users/me', payload)
  return data
}

export async function changePassword(payload: { old_password: string; new_password: string }): Promise<void> {
  await apiClient.post('/users/me/password', payload)
}

export async function uploadAvatar(file: File): Promise<User> {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await apiClient.post<User>('/users/me/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}
