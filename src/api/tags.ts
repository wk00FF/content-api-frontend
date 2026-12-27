import { apiClient } from './client'
import type { Tag } from '@/types/article'

export async function listTags(): Promise<Tag[]> {
  const { data } = await apiClient.get<Tag[]>('/tags/')
  return data
}

export async function createTag(name: string): Promise<Tag> {
  const { data } = await apiClient.post<Tag>('/tags/', { name })
  return data
}

export async function updateTag(id: number, name: string): Promise<Tag> {
  const { data } = await apiClient.put<Tag>(`/tags/${id}`, { name })
  return data
}

export async function deleteTag(id: number): Promise<void> {
  await apiClient.delete(`/tags/${id}`)
}