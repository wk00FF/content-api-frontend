/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

class FakeWebSocket {
  static instances: FakeWebSocket[] = []
  readyState = 0
  onopen: ((ev: any) => void) | null = null
  onmessage: ((ev: any) => void) | null = null
  onclose: ((ev: any) => void) | null = null
  onerror: ((ev: any) => void) | null = null
  closed = false
  url: string
  constructor(url: string) {
    this.url = url
    FakeWebSocket.instances.push(this)
    setTimeout(() => {
      this.readyState = 1
      this.onopen?.({})
    }, 0)
  }
  close() {
    this.closed = true
    this.readyState = 3
    this.onclose?.({ code: 1000 })
  }
}

;(globalThis as any).WebSocket = FakeWebSocket
;(globalThis as any).window = { location: { protocol: 'http:', host: 'localhost' } }

import { connect } from './client'

beforeEach(() => {
  FakeWebSocket.instances = []
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('ws client lifecycle', () => {
  it('two subscribers same channel, first close repeated, second continues, second close closes ws', () => {
    const a = connect('/ws/x')
    const b = connect('/ws/x')

    const cbA = vi.fn()
    const cbB = vi.fn()
    a.onMessage(cbA)
    b.onMessage(cbB)

    vi.runAllTimers()

    const ws = FakeWebSocket.instances[0]
    expect(ws).toBeDefined()

    ws.onmessage?.({ data: JSON.stringify({ type: 't', data: {}, event_id: 'e1', ts: 't' }) })
    expect(cbA).toHaveBeenCalled()
    expect(cbB).toHaveBeenCalled()

    a.close()
    a.close()
    a.close()

    expect(ws.closed).toBe(false)

    ws.onmessage?.({ data: JSON.stringify({ type: 't', data: {}, event_id: 'e2', ts: 't' }) })
    expect(cbB).toHaveBeenCalledTimes(2)

    b.close()
    expect(ws.closed).toBe(true)

    b.close()
    b.close()
  })

  it('closed subscriber callback stops receiving, other subscriber keeps receiving', () => {
    const a = connect('/ws/x')
    const b = connect('/ws/x')

    const cbA = vi.fn()
    const cbB = vi.fn()
    a.onMessage(cbA)
    b.onMessage(cbB)

    vi.runAllTimers()

    const ws = FakeWebSocket.instances[0]

    ws.onmessage?.({ data: JSON.stringify({ type: 't', data: {}, event_id: 'e1', ts: 't' }) })
    expect(cbA).toHaveBeenCalledTimes(1)
    expect(cbB).toHaveBeenCalledTimes(1)

    a.close()

    ws.onmessage?.({ data: JSON.stringify({ type: 't', data: {}, event_id: 'e2', ts: 't' }) })
    expect(cbA).toHaveBeenCalledTimes(1)
    expect(cbB).toHaveBeenCalledTimes(2)

    a.close()
    a.close()

    b.close()
    expect(ws.closed).toBe(true)

    b.close()
    b.close()
  })

  it('same callback in two subscriptions: unsubscribe first does not disable second', () => {
    const a = connect('/ws/x')
    const b = connect('/ws/x')

    const shared = vi.fn()
    const unsubA = a.onMessage(shared)
    b.onMessage(shared)

    vi.runAllTimers()
    const ws = FakeWebSocket.instances[0]

    ws.onmessage?.({ data: JSON.stringify({ type: 't', data: {}, event_id: 'e1', ts: 't' }) })
    expect(shared).toHaveBeenCalledTimes(1)

    unsubA()
    ws.onmessage?.({ data: JSON.stringify({ type: 't', data: {}, event_id: 'e2', ts: 't' }) })
    expect(shared).toHaveBeenCalledTimes(2)

    a.close()
    ws.onmessage?.({ data: JSON.stringify({ type: 't', data: {}, event_id: 'e3', ts: 't' }) })
    expect(shared).toHaveBeenCalledTimes(3)

    b.close()
  })

  it('same callback in two subscriptions: close first does not disable second', () => {
    const a = connect('/ws/x')
    const b = connect('/ws/x')

    const shared = vi.fn()
    a.onMessage(shared)
    b.onMessage(shared)

    vi.runAllTimers()
    const ws = FakeWebSocket.instances[0]

    ws.onmessage?.({ data: JSON.stringify({ type: 't', data: {}, event_id: 'e1', ts: 't' }) })
    expect(shared).toHaveBeenCalledTimes(1)

    a.close()
    ws.onmessage?.({ data: JSON.stringify({ type: 't', data: {}, event_id: 'e2', ts: 't' }) })
    expect(shared).toHaveBeenCalledTimes(2)

    b.close()
  })

  it('repeated unsubscribe() is idempotent and does not affect other subscription', () => {
    const a = connect('/ws/x')
    const b = connect('/ws/x')

    const shared = vi.fn()
    const unsubA = a.onMessage(shared)
    b.onMessage(shared)

    vi.runAllTimers()
    const ws = FakeWebSocket.instances[0]

    unsubA()
    unsubA()
    unsubA()

    ws.onmessage?.({ data: JSON.stringify({ type: 't', data: {}, event_id: 'e1', ts: 't' }) })
    expect(shared).toHaveBeenCalledTimes(1)

    b.close()
    a.close()
  })

  it('multiple registrations of same callback in one subscription released by close()', () => {
    const a = connect('/ws/x')
    const b = connect('/ws/x')

    const shared = vi.fn()
    a.onMessage(shared)
    a.onMessage(shared)
    b.onMessage(shared)

    vi.runAllTimers()
    const ws = FakeWebSocket.instances[0]

    ws.onmessage?.({ data: JSON.stringify({ type: 't', data: {}, event_id: 'e1', ts: 't' }) })
    expect(shared).toHaveBeenCalledTimes(1)

    a.close()
    ws.onmessage?.({ data: JSON.stringify({ type: 't', data: {}, event_id: 'e2', ts: 't' }) })
    expect(shared).toHaveBeenCalledTimes(2)

    b.close()
  })

  it('close() after unsubscribe() does not release registration twice', () => {
    const a = connect('/ws/x')
    const b = connect('/ws/x')

    const shared = vi.fn()
    const unsubA = a.onMessage(shared)
    b.onMessage(shared)

    vi.runAllTimers()
    const ws = FakeWebSocket.instances[0]

    unsubA()
    a.close()

    ws.onmessage?.({ data: JSON.stringify({ type: 't', data: {}, event_id: 'e1', ts: 't' }) })
    expect(shared).toHaveBeenCalledTimes(1)

    b.close()
  })

  it('one subscription registers same callback twice: first unsubscribe does not disable second', () => {
    const a = connect('/ws/x')
    const b = connect('/ws/x')

    const shared = vi.fn()
    const unsubA1 = a.onMessage(shared)
    a.onMessage(shared)
    b.onMessage(shared)

    vi.runAllTimers()
    const ws = FakeWebSocket.instances[0]

    ws.onmessage?.({ data: JSON.stringify({ type: 't', data: {}, event_id: 'e1', ts: 't' }) })
    expect(shared).toHaveBeenCalledTimes(1)

    unsubA1()
    ws.onmessage?.({ data: JSON.stringify({ type: 't', data: {}, event_id: 'e2', ts: 't' }) })
    expect(shared).toHaveBeenCalledTimes(2)

    a.close()
    ws.onmessage?.({ data: JSON.stringify({ type: 't', data: {}, event_id: 'e3', ts: 't' }) })
    expect(shared).toHaveBeenCalledTimes(3)

    b.close()
  })
})