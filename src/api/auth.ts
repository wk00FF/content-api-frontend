import { apiClient, authClient } from './client'
import type { TokenResponse, LoginPayload, RegisterPayload } from '@/types/auth'
import type { User } from '@/types'

export interface WsTicketResponse {
  ticket: string
  expires_in: number
}

export async function createWsTicket(): Promise<WsTicketResponse> {
  const { data } = await apiClient.post<WsTicketResponse>('/auth/ws-ticket')
  return data
}

export async function login(payload: LoginPayload): Promise<TokenResponse> {
  const formData = new URLSearchParams()
  formData.append('username', payload.email)
  formData.append('password', payload.password)

  const { data } = await authClient.post<TokenResponse>('/auth/login', formData, {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
  })
  return data
}

export async function register(payload: RegisterPayload): Promise<TokenResponse> {
  const { data } = await authClient.post<TokenResponse>('/auth/register', payload)
  return data
}

export async function refresh(refreshToken: string): Promise<TokenResponse> {
  const { data } = await authClient.post<TokenResponse>('/auth/refresh', {
    refresh_token: refreshToken,
  })
  return data
}

export async function getMe(): Promise<User> {
  const { data } = await apiClient.get<User>('/users/me')
  return data
}
