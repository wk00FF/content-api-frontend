import { useEffect, useRef } from 'react'
import { connect } from './client'
import type { WsMessage } from './types'

export function useWsChannel(
  path: string | null,
  onMessage: (msg: WsMessage) => void,
): void {
  const onMessageRef = useRef(onMessage)

  useEffect(() => {
    onMessageRef.current = onMessage
  })

  useEffect(() => {
    if (!path) return
    const conn = connect(path)
    const unsubscribe = conn.onMessage((msg) => {
      onMessageRef.current(msg)
    })
    return () => {
      unsubscribe()
      conn.close()
    }
  }, [path])
}