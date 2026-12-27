import { apiClient } from './client'
import type { User } from '@/types'

export async function listUsers(): Promise<User[]> {
  const { data } = await apiClient.get<User[]>('/users/')
  return data
}

export async function getUser(id: number): Promise<User> {
  const { data } = await apiClient.get<User>(`/users/${id}`)
  return data
}

export async function deleteUser(id: number): Promise<void> {
  await apiClient.delete(`/users/${id}`)
}