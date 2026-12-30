import { getAccessToken } from '@/lib/tokens'
import type { WsMessage } from './types'

const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
const defaultWsUrl = `${proto}//${window.location.host}`
const WS_URL = (import.meta.env.VITE_WS_URL as string | undefined) ?? defaultWsUrl
const DEDUP_SIZE = 500
const MAX_BACKOFF = 30000

interface Connection {
  ws: WebSocket | null
  path: string
  listeners: Set<(msg: WsMessage) => void>
  subscribers: number
  closedExplicitly: boolean
  reconnectAttempt: number
  reconnectTimer: ReturnType<typeof setTimeout> | null
  seenEventIds: Set<string>
  seenOrder: string[]
}

const connections = new Map<string, Connection>()

function getOrCreate(path: string): Connection {
  let conn = connections.get(path)
  if (!conn) {
    conn = {
      ws: null,
      path,
      listeners: new Set(),
      subscribers: 0,
      closedExplicitly: false,
      reconnectAttempt: 0,
      reconnectTimer: null,
      seenEventIds: new Set(),
      seenOrder: [],
    }
    connections.set(path, conn)
  }
  return conn
}

function buildUrl(path: string): string {
  const token = getAccessToken()
  const base = `${WS_URL}${path}`
  if (!token) return base
  const sep = path.includes('?') ? '&' : '?'
  return `${base}${sep}token=${encodeURIComponent(token)}`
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
  const ws = new WebSocket(buildUrl(conn.path))
  conn.ws = ws

  ws.onopen = () => {
    conn.reconnectAttempt = 0
  }

  ws.onmessage = (event) => {
    let parsed: WsMessage
    try {
      parsed = JSON.parse(event.data) as WsMessage
    } catch {
      return
    }
    if (!parsed || typeof parsed !== 'object') return
    if (parsed.event_id && !markSeen(conn, parsed.event_id)) return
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

export interface WsConnection {
  onMessage: (cb: (msg: WsMessage) => void) => () => void
  close: () => void
}

export function connect(path: string): WsConnection {
  const conn = getOrCreate(path)
  conn.subscribers += 1
  conn.closedExplicitly = false
  if (!conn.ws || conn.ws.readyState === WebSocket.CLOSED) {
    openSocket(conn)
  }

  const unsubscribe = (cb: (msg: WsMessage) => void) => {
    conn.listeners.delete(cb)
  }

  return {
    onMessage(cb) {
      conn.listeners.add(cb)
      return () => unsubscribe(cb)
    },
    close() {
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
        conn.listeners.clear()
        connections.delete(path)
      }
    },
  }
}