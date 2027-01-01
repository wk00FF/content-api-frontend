import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'
import { getAccessToken, getRefreshToken, clearTokens, setTokens } from '@/lib/tokens'
import { getAuthGeneration } from '@/lib/authGeneration'

const AUTH_ENDPOINTS = ['/auth/login', '/auth/refresh', '/auth/register']

const baseURL = import.meta.env.VITE_API_URL ?? '/api/v1'

export const apiClient: AxiosInstance = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Инстанс без интерцепторов для auth-запросов (login, refresh) — защита от рекурсии
export const authClient: AxiosInstance = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

function isValidToken(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

let isRefreshing = false
let refreshPromise: Promise<string | null> | null = null
let refreshGeneration = 0
let refreshCapturedGeneration = 0

// Request interceptor: добавляем Bearer токен
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAccessToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

// Response interceptor: обработка 401 с автоматическим refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }

    // Не повторяем refresh для auth-эндпоинтов
    const isAuthUrl = AUTH_ENDPOINTS.some((p) => originalRequest.url?.startsWith(p))
    if (isAuthUrl) {
      return Promise.reject(error)
    }

    // Защита от бесконечного цикла
    if (originalRequest._retry) {
      return Promise.reject(error)
    }

    if (error.response?.status === 401) {
      // Если refresh уже идёт для ТОГО ЖЕ поколения — дождаться и повторить
      if (isRefreshing && refreshPromise && refreshCapturedGeneration === getAuthGeneration()) {
        originalRequest._retry = true
        return refreshPromise.then((newToken) => {
          if (newToken) {
            originalRequest.headers.Authorization = `Bearer ${newToken}`
            return apiClient(originalRequest)
          }
          return Promise.reject(error)
        })
      }

      originalRequest._retry = true

      const refreshToken = getRefreshToken()
      if (!refreshToken) {
        clearTokens()
        window.dispatchEvent(new CustomEvent('auth:logout'))
        return Promise.reject(error)
      }

      isRefreshing = true
      const capturedGeneration = getAuthGeneration()
      refreshGeneration = capturedGeneration
      refreshCapturedGeneration = capturedGeneration
      refreshPromise = (async () => {
        try {
          const { data } = await authClient.post<{ access_token: string; refresh_token: string }>(
            '/auth/refresh',
            { refresh_token: refreshToken },
          )
          // Проверяем, что поколение авторизации не изменилось (logout/setAuth)
          if (getAuthGeneration() !== capturedGeneration) {
            // Устаревший refresh: не записываем токены, не очищаем, не шлём logout
            return null
          }
          const { access_token, refresh_token } = data
          if (!isValidToken(access_token) || !isValidToken(refresh_token)) {
            // Некорректный ответ refresh: не записываем токены, очищаем старые, шлём logout
            clearTokens()
            window.dispatchEvent(new CustomEvent('auth:logout'))
            return null
          }
          setTokens({ access: access_token, refresh: refresh_token })
          originalRequest.headers.Authorization = `Bearer ${access_token}`
          return access_token
        } catch {
          // Если поколение изменилось — не трогаем токены новой сессии и не шлём logout
          if (getAuthGeneration() !== capturedGeneration) {
            return null
          }
          clearTokens()
          window.dispatchEvent(new CustomEvent('auth:logout'))
          return null
        } finally {
          // Сбрасываем состояние только если это тот же refresh-запрос
          if (refreshGeneration === capturedGeneration) {
            isRefreshing = false
            refreshPromise = null
          }
        }
      })()

      return refreshPromise.then((newToken) => {
        if (newToken) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`
          return apiClient(originalRequest)
        }
        return Promise.reject(error)
      })
    }

    return Promise.reject(error)
  },
)

export default apiClient
