import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { createRoot } from 'react-dom/client'
import { ProfileModal } from './ProfileModal'
import { useAuthStore } from '@/store/auth'
import { updateMe, uploadAvatar } from '@/api/users'
import { getAuthGeneration } from '@/lib/authGeneration'

vi.mock('@/api/users', () => ({
  updateMe: vi.fn(),
  uploadAvatar: vi.fn(),
}))

vi.mock('@/lib/tokens', () => ({
  getAccessToken: vi.fn(() => 'access-token'),
  getRefreshToken: vi.fn(() => 'refresh-token'),
}))

const mockedUpdateMe = vi.mocked(updateMe)
const mockedUploadAvatar = vi.mocked(uploadAvatar)

const makeUser = (id: number, email: string) => ({
  id,
  email,
  name: `User ${id}`,
  is_active: true,
  is_superuser: false,
  created_at: '',
})

function resetStore() {
  const state = useAuthStore.getState()
  state.logout()
}

beforeEach(() => {
  resetStore()
  vi.clearAllMocks()
})

afterEach(() => {
  resetStore()
  vi.restoreAllMocks()
})

describe('ProfileModal: защита от устаревших ответов после смены сессии', () => {
  it('updateMe не обновляет состояние после смены сессии', async () => {
    const newUser = makeUser(2, 'new@example.com') as never

    useAuthStore.getState().setAuth(newUser, {
      access: 'access-new',
      refresh: 'refresh-new',
    })

    expect(useAuthStore.getState().user).toEqual(newUser)

    const generationBefore = getAuthGeneration()

    let resolveUpdateMe!: (user: typeof newUser) => void
    const updateMePromise = new Promise<typeof newUser>((resolve) => {
      resolveUpdateMe = resolve
    })
    mockedUpdateMe.mockImplementation(() => updateMePromise)

    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    root.render(<ProfileModal />)

    const nameInput = container.querySelector('input#profile-name') as HTMLInputElement
    const emailInput = container.querySelector('input#profile-email') as HTMLInputElement
    const submitButton = container.querySelector('button[type="submit"]') as HTMLButtonElement

    nameInput.value = 'New Name'
    nameInput.dispatchEvent(new Event('change', { bubbles: true }))
    emailInput.value = 'new@email.com'
    emailInput.dispatchEvent(new Event('change', { bubbles: true }))
    submitButton.click()

    // Меняем сессию пока запрос висит
    useAuthStore.getState().logout()
    useAuthStore.getState().setAuth(newUser, {
      access: 'access-new-2',
      refresh: 'refresh-new-2',
    })

    expect(getAuthGeneration()).not.toBe(generationBefore)

    const staleUser = makeUser(99, 'stale@example.com') as never
    resolveUpdateMe(staleUser)
    await updateMePromise

    // Состояние нового пользователя не должно измениться
    expect(useAuthStore.getState().user).toEqual(newUser)
    expect(useAuthStore.getState().token).toBe('access-new-2')

    root.unmount()
  })

  it('uploadAvatar не обновляет состояние после смены сессии', async () => {
    const newUser = makeUser(2, 'new@example.com') as never

    useAuthStore.getState().setAuth(newUser, {
      access: 'access-new',
      refresh: 'refresh-new',
    })

    expect(useAuthStore.getState().user).toEqual(newUser)

    const generationBefore = getAuthGeneration()

    let resolveUploadAvatar!: (user: typeof newUser) => void
    const uploadAvatarPromise = new Promise<typeof newUser>((resolve) => {
      resolveUploadAvatar = resolve
    })
    mockedUploadAvatar.mockImplementation(() => uploadAvatarPromise)

    const container = document.createElement('div')
    document.body.appendChild(container)
    const root = createRoot(container)
    root.render(<ProfileModal />)

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File(['test'], 'avatar.png', { type: 'image/png' })
    // Simulate file selection
    Object.defineProperty(fileInput, 'files', { value: [file], writable: false })
    fileInput.dispatchEvent(new Event('change', { bubbles: true }))

    // Меняем сессию пока запрос висит
    useAuthStore.getState().logout()
    useAuthStore.getState().setAuth(newUser, {
      access: 'access-new-2',
      refresh: 'refresh-new-2',
    })

    expect(getAuthGeneration()).not.toBe(generationBefore)

    const staleUser = makeUser(99, 'stale@example.com') as never
    resolveUploadAvatar(staleUser)
    await uploadAvatarPromise

    // Состояние нового пользователя не должно измениться
    expect(useAuthStore.getState().user).toEqual(newUser)
    expect(useAuthStore.getState().token).toBe('access-new-2')

    root.unmount()
  })
})
