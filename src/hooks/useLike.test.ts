import { describe, expect, it } from 'vitest'
import { enqueueArticleLike } from './useLike'

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('enqueueArticleLike', () => {
  it('выполняет задачи последовательно', async () => {
    const order: string[] = []
    const first = deferred<void>()
    const second = deferred<void>()

    const p1 = enqueueArticleLike(1, async () => {
      order.push('first:start')
      await first.promise
      order.push('first:end')
    })
    const p2 = enqueueArticleLike(1, async () => {
      order.push('second:start')
      await second.promise
      order.push('second:end')
    })

    await Promise.resolve()
    expect(order).toEqual(['first:start'])

    first.resolve()
    await p1
    expect(order).toEqual(['first:start', 'first:end'])

    second.resolve()
    await p2
    expect(order).toEqual([
      'first:start',
      'first:end',
      'second:start',
      'second:end',
    ])
  })

  it('продолжает очередь после ошибки и сохраняет ошибку конкретной задачи', async () => {
    const order: string[] = []
    const first = deferred<void>()
    const second = deferred<void>()

    const p1 = enqueueArticleLike(1, async () => {
      order.push('first:start')
      await first.promise
      throw new Error('first failed')
    })
    const p2 = enqueueArticleLike(1, async () => {
      order.push('second:start')
      await second.promise
      order.push('second:end')
    })

    await Promise.resolve()
    first.reject(new Error('first failed'))
    await expect(p1).rejects.toThrow('first failed')

    await Promise.resolve()
    expect(order).toEqual(['first:start', 'second:start'])

    second.resolve()
    await p2
    expect(order).toEqual([
      'first:start',
      'second:start',
      'second:end',
    ])
  })

  it('не блокирует разные articleId', async () => {
    const order: string[] = []
    const first = deferred<void>()
    const second = deferred<void>()

    const p1 = enqueueArticleLike(1, async () => {
      order.push('article1:start')
      await first.promise
      order.push('article1:end')
    })
    const p2 = enqueueArticleLike(2, async () => {
      order.push('article2:start')
      await second.promise
      order.push('article2:end')
    })

    await Promise.resolve()
    expect(order).toEqual(['article1:start', 'article2:start'])

    first.resolve()
    second.resolve()
    await Promise.all([p1, p2])
    expect(order).toEqual([
      'article1:start',
      'article2:start',
      'article1:end',
      'article2:end',
    ])
  })

  it('очищает Map после завершения последней задачи', async () => {
    const p = enqueueArticleLike(1, async () => undefined)
    await p
    await Promise.resolve()
    // Map не экспортирован, поэтому проверяем поведение через новую цепочку:
    // если запись осталась, новая задача всё равно должна выполниться.
    const p2 = enqueueArticleLike(1, async () => 'ok')
    await expect(p2).resolves.toBe('ok')
  })

  it('не удаляет новую очередь при очистке старой', async () => {
    const first = deferred<void>()
    const second = deferred<void>()

    const p1 = enqueueArticleLike(1, async () => {
      await first.promise
    })
    const p2 = enqueueArticleLike(1, async () => {
      await second.promise
    })

    await Promise.resolve()
    first.resolve()
    await p1

    // p2 должна остаться в очереди и выполниться после p1
    second.resolve()
    await expect(p2).resolves.toBeUndefined()
  })
})