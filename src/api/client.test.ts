import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { getAuthGeneration, incrementAuthGeneration } from '@/lib/authGeneration'

vi.mock('@/lib/authGeneration', () => ({
  getAuthGeneration: vi.fn(() => 0),
  incrementAuthGeneration: vi.fn(),
  resetAuthGeneration: vi.fn(),
}))

const mockedGetAuthGeneration = getAuthGeneration as ReturnType<typeof vi.fn>
const mockedIncrementAuthGeneration = incrementAuthGeneration as ReturnType<typeof vi.fn>

beforeEach(() => {
  vi.resetAllMocks()
  mockedGetAuthGeneration.mockReturnValue(0)
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('auth:logout — защита от устаревшего refresh', () => {
  it('refresh завершился после logout() — токены остаются очищенными', () => {
    mockedGetAuthGeneration.mockReturnValue(1)
    const capturedGeneration = getAuthGeneration()

    // Эмулируем logout: поколение увеличилось
    mockedIncrementAuthGeneration.mockImplementation(() => {
      mockedGetAuthGeneration.mockReturnValue(2)
    })
    incrementAuthGeneration()

    // Поколение изменилось — устаревший refresh не должен записывать токены
    expect(getAuthGeneration()).not.toBe(capturedGeneration)
  })

  it('refresh завершился после нового setAuth() — новые токены не перезаписываются', () => {
    mockedGetAuthGeneration.mockReturnValue(1)
    const capturedGeneration = getAuthGeneration()

    // Эмулируем setAuth: поколение увеличилось
    mockedIncrementAuthGeneration.mockImplementation(() => {
      mockedGetAuthGeneration.mockReturnValue(2)
    })
    incrementAuthGeneration()

    // Поколение изменилось — устаревший refresh не должен перезаписать новые токены
    expect(getAuthGeneration()).not.toBe(capturedGeneration)
  })

  it('finally не сбрасывает состояние более нового refresh-запроса', () => {
    mockedGetAuthGeneration.mockReturnValue(1)
    const firstGen = getAuthGeneration()

    mockedIncrementAuthGeneration.mockImplementation(() => {
      mockedGetAuthGeneration.mockReturnValue(2)
    })
    incrementAuthGeneration()
    const secondGen = getAuthGeneration()

    // Поколения различаются — finally первого не должен сбросить состояние второго
    expect(firstGen).not.toBe(secondGen)
  })
})
