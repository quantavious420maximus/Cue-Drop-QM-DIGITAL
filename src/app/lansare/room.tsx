'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ButtonLink } from '../../components/ui/button'
import { Card } from '../../components/ui/card'
import type { WaitingRoomView } from '../../lib/antifrauda'
import { useT } from '../../lib/i18n/client'
import { DEVICE_COOKIE, QUEUE_SESSION_COOKIE, TOKEN_COOKIE } from '../../lib/launch-cookies'
import { waitingRoomAction } from './actions'

const POLL_MS = 3000
const DAY = 60 * 60 * 24

function readCookie(name: string): string | null {
  const hit = document.cookie.split('; ').find((c) => c.startsWith(`${name}=`))
  return hit ? decodeURIComponent(hit.slice(name.length + 1)) : null
}

function writeCookie(name: string, value: string, maxAge: number): void {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; samesite=lax${location.protocol === 'https:' ? '; secure' : ''}`
}

/** A random opaque id kept in a cookie. It is not a person's data. */
function ensureCookie(name: string, maxAge: number): string {
  const existing = readCookie(name)
  if (existing) return existing
  const id = crypto.randomUUID()
  writeCookie(name, id, maxAge)
  return id
}

export function WaitingRoom() {
  const router = useRouter()
  const { t } = useT()
  const [view, setView] = useState<WaitingRoomView | null>(null)

  useEffect(() => {
    let stopped = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const session = ensureCookie(QUEUE_SESSION_COOKIE, DAY)
    ensureCookie(DEVICE_COOKIE, 365 * DAY)
    const poll = async () => {
      let next: WaitingRoomView | null = null
      try {
        next = await waitingRoomAction(session)
      } catch {
        next = null // a missed poll is not an error: try again in 3 seconds
      }
      if (stopped) return
      if (next) setView(next)
      if (next?.active && next.admitted && next.token) {
        writeCookie(TOKEN_COOKIE, next.token, 600)
        router.push('/magazin')
        return
      }
      timer = setTimeout(poll, POLL_MS)
    }
    void poll()
    return () => {
      stopped = true
      if (timer) clearTimeout(timer)
    }
  }, [router])

  if (view === null) return <p className="text-ink-3">{t('cf.wr.loading')}</p>

  if (!view.active) {
    return (
      <Card>
        <p className="ds-section-title">{t('cf.wr.off.title')}</p>
        <p className="mt-2 text-sm text-ink-3">{t('cf.wr.off.text')}</p>
        <div className="mt-4"><ButtonLink href="/magazin">{t('cf.wr.toShop')}</ButtonLink></div>
      </Card>
    )
  }

  if (view.state === 'invalid') {
    return (
      <Card>
        <p className="ds-section-title">{t('cf.wr.invalid.title')}</p>
        <p className="mt-2 text-sm text-ink-3">{t('cf.wr.invalid.text')}</p>
      </Card>
    )
  }

  if (view.admitted) {
    return (
      <Card>
        <p className="ds-section-title">{t('cf.wr.turn.title')}</p>
        <p className="mt-2 text-sm text-ink-3">{t('cf.wr.turn.text')}</p>
        <div className="mt-4"><ButtonLink href="/magazin">{t('cf.wr.toShop')}</ButtonLink></div>
      </Card>
    )
  }

  return (
    <Card aria-live="polite">
      <p className="text-sm text-ink-3">{view.slow ? t('cf.wr.slowQueue') : t('cf.wr.room')}</p>
      <p className="mt-1 text-3xl font-semibold" data-testid="queue-position">{t('cf.wr.place', { n: view.position })}</p>
      <p className="mt-2 text-ink-3">
        {view.ahead === 0 ? t('cf.wr.next') : view.ahead === 1 ? t('cf.wr.ahead.one') : t('cf.wr.ahead.many', { n: view.ahead })}
      </p>
      {view.slow && (
        <p className="mt-3 text-sm text-ink-3">{t('cf.wr.slow')}</p>
      )}
      <p className="mt-4 text-sm text-ink-3">{t('cf.wr.stay')}</p>
    </Card>
  )
}
