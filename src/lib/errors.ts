export function getApiErrorMessage(error: unknown, fallback: string): string {
  const detail =
    error &&
    typeof error === 'object' &&
    'response' in error &&
    (error as { response?: { data?: { detail?: unknown } } }).response
      ? (error as { response: { data: { detail: unknown } } }).response.data
          ?.detail
      : null;

  return typeof detail === 'string' ? detail : fallback;
}
