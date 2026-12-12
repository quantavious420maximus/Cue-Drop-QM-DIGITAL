'use client'

import { useEffect, useState } from 'react'

/** The event the owner's switches announce, so the banner does not wait for its next look. */
export const OPS_CHANGED = 'scena:ops-changed'

const EVERY_MS = 10_000

/**
 * A strip at the top of every page while the stage is read-only: whoever sees it knows why their changes are refused. It asks the server every ten seconds
 * (and at once when the owner flips a switch on this page); a session that is not signed in gets nothing, so the sign-in page shows no strip.
 */
export function ReadOnlyBanner({ text }: { text: string }) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    let alive = true
    const look = async () => {
      if (document.hidden) return
      try {
        const res = await fetch('/api/regie/modul', { cache: 'no-store' })
        if (!res.ok) return
        const body = (await res.json()) as { read_only?: boolean }
        if (alive) setOn(body.read_only === true)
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
  if (!on) return null
  return (
    <div role="status" data-hide-in-pane data-testid="readonly-banner" className="border-b border-warn bg-sunken px-4 py-2 text-center text-sm font-semibold text-warn-ink">
      {text}
    </div>
  )
}
