import { describe, expect, it } from 'vitest'
import { enqueueArticleLike, articleLikeQueues, enqueueCommentLike, commentLikeQueues } from './useLike'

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
    expect(articleLikeQueues.has(1)).toBe(false)
  })

  it('не удаляет новую очередь при очистке старой (гонка)', async () => {
    const first = deferred<void>()
    const second = deferred<void>()
    const third = deferred<void>()

    let cStarted = false

    const p1 = enqueueArticleLike(1, async () => {
      await first.promise
    })
    const p2 = enqueueArticleLike(1, async () => {
      await second.promise
    })

    await Promise.resolve()
    first.resolve()
    await p1

    // После завершения A ставим C в очередь
    const p3 = enqueueArticleLike(1, async () => {
      cStarted = true
      await third.promise
    })

    // C не должна стартовать раньше B
    await Promise.resolve()
    expect(cStarted).toBe(false)

    second.resolve()
    await p2
    third.resolve()
    await p3
    expect(cStarted).toBe(true)
  })
})

describe('enqueueCommentLike', () => {
  it('выполняет задачи последовательно', async () => {
    const order: string[] = []
    const first = deferred<void>()
    const second = deferred<void>()

    const p1 = enqueueCommentLike(1, async () => {
      order.push('first:start')
      await first.promise
      order.push('first:end')
    })
    const p2 = enqueueCommentLike(1, async () => {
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

  it('продолжает очередь после ошибки', async () => {
    const order: string[] = []
    const first = deferred<void>()
    const second = deferred<void>()

    const p1 = enqueueCommentLike(1, async () => {
      order.push('first:start')
      await first.promise
      throw new Error('first failed')
    })
    const p2 = enqueueCommentLike(1, async () => {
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

  it('не блокирует разные commentId', async () => {
    const order: string[] = []
    const first = deferred<void>()
    const second = deferred<void>()

    const p1 = enqueueCommentLike(1, async () => {
      order.push('comment1:start')
      await first.promise
      order.push('comment1:end')
    })
    const p2 = enqueueCommentLike(2, async () => {
      order.push('comment2:start')
      await second.promise
      order.push('comment2:end')
    })

    await Promise.resolve()
    expect(order).toEqual(['comment1:start', 'comment2:start'])

    first.resolve()
    second.resolve()
    await Promise.all([p1, p2])
    expect(order).toEqual([
      'comment1:start',
      'comment2:start',
      'comment1:end',
      'comment2:end',
    ])
  })

  it('очищает Map после завершения последней задачи', async () => {
    const p = enqueueCommentLike(1, async () => undefined)
    await p
    await Promise.resolve()
    expect(commentLikeQueues.has(1)).toBe(false)
  })

  it('не удаляет новую очередь при очистке старой (гонка)', async () => {
    const first = deferred<void>()
    const second = deferred<void>()
    const third = deferred<void>()

    let cStarted = false

    const p1 = enqueueCommentLike(1, async () => {
      await first.promise
    })
    const p2 = enqueueCommentLike(1, async () => {
      await second.promise
    })

    await Promise.resolve()
    first.resolve()
    await p1

    const p3 = enqueueCommentLike(1, async () => {
      cStarted = true
      await third.promise
    })

    await Promise.resolve()
    expect(cStarted).toBe(false)

    second.resolve()
    await p2
    third.resolve()
    await p3
    expect(cStarted).toBe(true)
  })
})