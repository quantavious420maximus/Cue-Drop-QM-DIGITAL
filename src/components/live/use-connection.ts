'use client'

import { useCallback, useEffect, useState } from 'react'
import { connReduce, connStart, connText, connView, type Conn, type ConnView } from './connection'
import type { TFn } from '../../lib/i18n'

/**
 * The connection facts of a screen that polls. The poll says how each attempt ended (`mark(true)` or `mark(false)`); the tab being hidden or
 * shown is followed here.
 */
export function useConnection(): { conn: Conn; mark(ok: boolean): void } {
  const [conn, setConn] = useState(() => connStart(Date.now()))
  const mark = useCallback((ok: boolean) => setConn((c) => connReduce(c, { type: ok ? 'ok' : 'fail', at: Date.now() })), [])
  useEffect(() => {
    const onVisible = () => setConn((c) => connReduce(c, { type: document.hidden ? 'hidden' : 'visible', at: Date.now() }))
    onVisible()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])
  return { conn, mark }
}

/** The view of the facts, read again every second so the age moves by itself. */
export function useConnView(conn: Conn): ConnView {
  const [now, setNow] = useState(conn.startedAt)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [])
  // a poll that answered after the last tick is never read with an older clock
  return connView(conn, Math.max(now, conn.lastOkAt ?? 0, conn.resumedAt ?? 0))
}

/** The words of a view in the page's language. */
export function connWords(t: TFn, v: ConnView): string {
  const { key, n } = connText(v)
  return t(key, { n })
}
