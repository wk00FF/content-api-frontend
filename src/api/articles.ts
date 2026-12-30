import { apiClient } from './client'
import type { Article, ArticleCreate, ArticleListParams, Category } from '@/types/article'
import type { Comment } from '@/types/comment'
import type { Page, LikeResponse } from '@/types/pagination'

export async function listArticles(
  params?: ArticleListParams,
): Promise<Page<Article>> {
  const queryParams = new URLSearchParams()

  if (params?.limit !== undefined) queryParams.set('limit', String(params.limit))
  if (params?.offset !== undefined)
    queryParams.set('offset', String(params.offset))
  if (params?.category_id !== undefined)
    queryParams.set('category_id', String(params.category_id))
  if (params?.user_id !== undefined)
    queryParams.set('user_id', String(params.user_id))
  if (params?.tag_id !== undefined) queryParams.set('tag_id', String(params.tag_id))
  if (params?.search !== undefined) queryParams.set('search', params.search)
  if (params?.sort_by !== undefined) queryParams.set('sort_by', params.sort_by)
  if (params?.order !== undefined) queryParams.set('order', params.order)

  const qs = queryParams.toString()
  const url = qs ? `/articles/?${qs}` : '/articles/'

  const { data } = await apiClient.get<Page<Article>>(url)
  return data
}

export async function getArticle(id: number): Promise<Article> {
  const { data } = await apiClient.get<Article>(`/articles/${id}`)
  return data
}

export async function createArticle(payload: ArticleCreate): Promise<Article> {
  const { data } = await apiClient.post<Article>('/articles/', payload)
  return data
}

export async function updateArticle(
  id: number,
  payload: ArticleCreate,
): Promise<Article> {
  const { data } = await apiClient.put<Article>(`/articles/${id}`, payload)
  return data
}

export async function uploadCover(articleId: number, file: File): Promise<Article> {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await apiClient.post<Article>(`/articles/${articleId}/cover`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function deleteCover(articleId: number): Promise<Article> {
  const { data } = await apiClient.delete<Article>(`/articles/${articleId}/cover`)
  return data
}

export async function deleteArticle(id: number): Promise<void> {
  await apiClient.delete(`/articles/${id}`)
}

export async function likeArticle(id: number): Promise<LikeResponse> {
  const { data } = await apiClient.post<LikeResponse>(`/articles/${id}/like`)
  return data
}

export async function unlikeArticle(id: number): Promise<LikeResponse> {
  const { data } = await apiClient.delete<LikeResponse>(`/articles/${id}/like`)
  return data
}

export async function getArticleComments(id: number): Promise<Comment[]> {
  const { data } = await apiClient.get<Comment[]>(`/articles/${id}/comments`)
  return data
}

export async function listCategories(): Promise<Category[]> {
  const { data } = await apiClient.get<Category[]>('/categories/')
  return data
}
