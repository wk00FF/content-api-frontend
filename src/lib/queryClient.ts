import { QueryClient } from '@tanstack/react-query'

function isFinalClientError(error: unknown): boolean {
  const status =
    error && typeof error === 'object' && 'response' in error
      ? (error as { response?: { status?: number } }).response?.status
      : undefined
  return typeof status === 'number' && status >= 400 && status < 500
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        if (isFinalClientError(error)) return false
        return failureCount < 3
      },
    },
    mutations: {
      retry: (failureCount, error) => {
        if (isFinalClientError(error)) return false
        return failureCount < 1
      },
    },
  },
})

export default queryClient