export function getApiErrorMessage(error: unknown, fallback: string): string {
  const detail =
    error &&
    typeof error === 'object' &&
    'response' in error &&
    (error as { response?: { data?: { detail?: unknown } } }).response
      ? (error as { response: { data: { detail: unknown } } }).response.data
          ?.detail
      : null;

  if (typeof detail === 'string') {
    return detail;
  }

  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object') {
          const obj = item as { message?: unknown; msg?: unknown };
          if (typeof obj.msg === 'string') return obj.msg;
          if (typeof obj.message === 'string') return obj.message;
        }
        return null;
      })
      .filter((m): m is string => typeof m === 'string' && m.trim() !== '');

    if (messages.length > 0) {
      return messages.join('; ');
    }
    return fallback;
  }

  if (detail && typeof detail === 'object') {
    const obj = detail as { message?: unknown; msg?: unknown };
    if (typeof obj.msg === 'string' && obj.msg.trim() !== '') {
      return obj.msg;
    }
    if (typeof obj.message === 'string' && obj.message.trim() !== '') {
      return obj.message;
    }
  }

  return fallback;
}
