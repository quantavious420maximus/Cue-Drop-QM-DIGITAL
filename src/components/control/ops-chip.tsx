'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useT } from '../../lib/i18n/client'
import { OPS_CHANGED } from '../read-only-banner'

type Level = 'ok' | 'amber' | 'red'

const EVERY_MS = 15_000

/**
 * The small indicator in the header of Event Control, for the owner only: grey when all is well, amber when a switch is on or a service is failing, red when
 * the data store does not answer or the stage is read-only. It links to the status page. The page decides who gets it; the route behind it answers 403 to anybody else.
 */
export function OpsChip() {
  const { t } = useT()
  const [level, setLevel] = useState<Level>('ok')
  useEffect(() => {
    let alive = true
    const look = async () => {
      if (document.hidden) return
      try {
        const res = await fetch('/api/regie/stare?nivel=1', { cache: 'no-store' })
        if (!res.ok) return
        const body = (await res.json()) as { level?: Level }
        if (alive && (body.level === 'ok' || body.level === 'amber' || body.level === 'red')) setLevel(body.level)
      } catch {
        // offline: keep what was shown
      }
    }
    void look()
    const timer = setInterval(look, EVERY_MS)
    window.addEventListener(OPS_CHANGED, look)
    return () => {
      alive = false
      clearInterval(timer)
      window.removeEventListener(OPS_CHANGED, look)
    }
  }, [])
  const title = t(`ops.chip.${level}`)
  return (
    <Link href="/regie/stare" className="ops-chip" data-testid="ops-chip" data-level={level} title={`${title}. ${t('ops.chip.open')}`} aria-label={`${t('ops.chip.label')}: ${title}`}>
      <span className="ops-chip-dot" aria-hidden="true" />
      {t('ops.chip.label')}
    </Link>
  )
}
