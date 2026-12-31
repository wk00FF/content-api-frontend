import { createWsTicket } from '@/api/auth'
import { isWsMessage } from './types'
import type { WsMessage } from './types'

const proto = typeof window !== 'undefined' && window.location?.protocol === 'https:' ? 'wss:' : 'ws:'
const defaultWsUrl = typeof window !== 'undefined' && window.location?.host ? `${proto}//${window.location.host}` : 'ws://localhost'
const WS_URL = (import.meta.env.VITE_WS_URL as string | undefined) ?? defaultWsUrl
const DEDUP_SIZE = 500
const MAX_BACKOFF = 30000

const USERS_PATH = '/ws/users'

interface Connection {
  ws: WebSocket | null
  path: string
  listeners: Set<(msg: WsMessage) => void>
  listenerRefs: Map<(msg: WsMessage) => void, number>
  subscribers: number
  closedExplicitly: boolean
  reconnectAttempt: number
  reconnectTimer: ReturnType<typeof setTimeout> | null
  seenEventIds: Set<string>
  seenOrder: string[]
  opening: boolean
}

const connections = new Map<string, Connection>()

function getOrCreate(path: string): Connection {
  let conn = connections.get(path)
  if (!conn) {
    conn = {
      ws: null,
      path,
      listeners: new Set(),
      listenerRefs: new Map(),
      subscribers: 0,
      closedExplicitly: false,
      reconnectAttempt: 0,
      reconnectTimer: null,
      seenEventIds: new Set(),
      seenOrder: [],
      opening: false,
    }
    connections.set(path, conn)
  }
  return conn
}

function buildUrl(path: string, ticket?: string): string {
  if (ticket) {
    return `${WS_URL}${path}?ticket=${encodeURIComponent(ticket)}`
  }
  return `${WS_URL}${path}`
}

function markSeen(conn: Connection, eventId: string): boolean {
  if (conn.seenEventIds.has(eventId)) return false
  conn.seenEventIds.add(eventId)
  conn.seenOrder.push(eventId)
  if (conn.seenOrder.length > DEDUP_SIZE) {
    const old = conn.seenOrder.shift()
    if (old) conn.seenEventIds.delete(old)
  }
  return true
}

function scheduleReconnect(conn: Connection) {
  if (conn.closedExplicitly) return
  if (conn.reconnectTimer) return
  const delay = Math.min(1000 * Math.pow(2, conn.reconnectAttempt), MAX_BACKOFF)
  conn.reconnectAttempt += 1
  conn.reconnectTimer = setTimeout(() => {
    conn.reconnectTimer = null
    openSocket(conn)
  }, delay)
}

function openSocket(conn: Connection) {
  if (conn.ws && (conn.ws.readyState === WebSocket.OPEN || conn.ws.readyState === WebSocket.CONNECTING)) {
    return
  }
  if (conn.opening) return
  const needsTicket = conn.path === USERS_PATH
  if (needsTicket) {
    conn.opening = true
    createWsTicket()
      .then((res) => {
        conn.opening = false
        if (conn.closedExplicitly) return
        if (conn.subscribers <= 0) return
        if (conn.ws && (conn.ws.readyState === WebSocket.OPEN || conn.ws.readyState === WebSocket.CONNECTING)) return
        if (typeof res?.ticket !== 'string' || res.ticket.trim() === '') {
          scheduleReconnect(conn)
          return
        }
        const ws = new WebSocket(buildUrl(conn.path, res.ticket))
        conn.ws = ws
        attachHandlers(conn, ws)
      })
      .catch(() => {
        conn.opening = false
        if (conn.closedExplicitly) return
        if (conn.subscribers <= 0) return
        scheduleReconnect(conn)
      })
    return
  }
  const ws = new WebSocket(buildUrl(conn.path))
  conn.ws = ws
  attachHandlers(conn, ws)
}

function attachHandlers(conn: Connection, ws: WebSocket) {
  ws.onopen = () => {
    conn.reconnectAttempt = 0
  }

  ws.onmessage = (event) => {
    let parsed: unknown
    try {
      parsed = JSON.parse(event.data)
    } catch {
      return
    }
    if (!isWsMessage(parsed)) return
    if (!markSeen(conn, parsed.event_id)) return
    for (const cb of conn.listeners) {
      try {
        cb(parsed)
      } catch {
        // ignore listener errors
      }
    }
  }

  ws.onclose = (event) => {
    conn.ws = null
    if (conn.closedExplicitly) return
    if (event.code === 1008) return
    scheduleReconnect(conn)
  }

  ws.onerror = () => {
    // onclose will handle reconnect
  }
}

function releaseListener(conn: Connection, cb: (msg: WsMessage) => void) {
  const count = conn.listenerRefs.get(cb) ?? 0
  if (count <= 1) {
    conn.listenerRefs.delete(cb)
    conn.listeners.delete(cb)
  } else {
    conn.listenerRefs.set(cb, count - 1)
  }
}

export interface WsConnection {
  onMessage: (cb: (msg: WsMessage) => void) => () => void
  close: () => void
}

interface Registration {
  cb: (msg: WsMessage) => void
  released: boolean
}

export function connect(path: string): WsConnection {
  const conn = getOrCreate(path)
  conn.subscribers += 1
  conn.closedExplicitly = false
  if (!conn.ws || conn.ws.readyState === WebSocket.CLOSED) {
    openSocket(conn)
  }

  let closed = false
  const ownRegistrations: Registration[] = []

  const releaseOne = (cb: (msg: WsMessage) => void) => {
    const reg = ownRegistrations.find((r) => r.cb === cb && !r.released)
    if (reg) {
      reg.released = true
      releaseListener(conn, cb)
    }
  }

  return {
    onMessage(cb) {
      ownRegistrations.push({ cb, released: false })
      conn.listenerRefs.set(cb, (conn.listenerRefs.get(cb) ?? 0) + 1)
      conn.listeners.add(cb)
      return () => releaseOne(cb)
    },
    close() {
      if (closed) return
      closed = true
      for (const reg of ownRegistrations) {
        if (!reg.released) {
          reg.released = true
          releaseListener(conn, reg.cb)
        }
      }
      ownRegistrations.length = 0
      conn.subscribers -= 1
      if (conn.subscribers <= 0) {
        conn.subscribers = 0
        conn.closedExplicitly = true
        if (conn.reconnectTimer) {
          clearTimeout(conn.reconnectTimer)
          conn.reconnectTimer = null
        }
        if (conn.ws) {
          try {
            conn.ws.close()
          } catch {
            // ignore
          }
          conn.ws = null
        }
        connections.delete(path)
      }
    },
  }
}