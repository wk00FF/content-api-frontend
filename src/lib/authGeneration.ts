// Общий счётчик поколения авторизации.
// Используется и Zustand-стором (src/store/auth.ts), и Axios-интерцептором (src/api/client.ts),
// чтобы устаревший refresh не мог перезаписать токены новой сессии или вызвать лишний auth:logout.
let authGeneration = 0

export function getAuthGeneration(): number {
  return authGeneration
}

export function incrementAuthGeneration(): number {
  authGeneration += 1
  return authGeneration
}

export function resetAuthGeneration(): void {
  authGeneration = 0
}
