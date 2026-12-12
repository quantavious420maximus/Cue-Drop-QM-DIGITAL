'use client'

import './live.css'
import Link from 'next/link'
import { useLayoutEffect, useRef } from 'react'
import { clockLabel } from '../../lib/live-client'
import { connOk, type Conn } from './connection'
import { connWords, useConnView } from './use-connection'
import { useLive } from './use-live'
import { useT } from '../../lib/i18n/client'
import { tr } from '../../lib/i18n/glossary-control'
import { trScenario } from '../../lib/i18n/glossary-scenarios'

/**
 * Whether this screen is getting updates and how old what it shows is: a quiet pill that says „actualizat acum X s” while the poll works,
 * „se reconectează…” after a poll that failed, and „date vechi de X min” (warning tone and a warning sign, not the colour alone) once the last
 * good poll is older than `STALE_MS`. It never says more than the poll knows; a hidden tab is a pause, not an error. The pill says nothing about
 * where the numbers come from: „Live” is only ever said by the data source itself. A screen reader hears the changes of state, not the seconds.
 */
export function FreshnessPill({ conn, inline }: { conn: Conn; inline?: boolean }) {
  const { t } = useT()
  const view = useConnView(conn)
  const ok = connOk(view.state)
  const stale = view.state === 'stale'
  return (
    <div className="ds-conn" data-online={ok} data-state={view.state} data-inline={inline ? '' : undefined} data-testid="live-dot" title={stale ? t('conn.stale.title') : ok ? t('live.on') : t('live.off')}>
      {stale ? <StaleSign className="ds-conn-sign" /> : <span aria-hidden="true" className="ds-dot" data-tone={ok ? 'ok' : undefined} />}
      <span className="sr-only" aria-live="polite">{stale ? t('conn.say.stale') : ok ? t('conn.say.ok') : t('conn.say.reconnecting')}</span>
      <span className="ds-conn-text">{connWords(t, view)}</span>
    </div>
  )
}

/** The warning sign of old data: a triangle with a mark, so the state is not said by colour alone. */
export function StaleSign({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M12 4 2.500 20h19L12 4Z" />
      <path d="M12 10v4.500M12 17.500v.010" />
    </svg>
  )
}

/**
 * The pill of a screen that only knows whether its last poll worked (the wall of `/regie`): the two words it always had. A screen that knows
 * when its data arrived uses `FreshnessPill`.
 */
export function ConnectionPill({ online, inline }: { online: boolean; inline?: boolean }) {
  const { t } = useT()
  return (
    <div className="ds-conn" data-online={online} data-inline={inline ? '' : undefined} data-testid="live-dot" title={online ? t('live.on') : t('live.off')}>
      <span aria-hidden="true" className="ds-dot" data-tone={online ? 'ok' : undefined} />
      <span>{online ? t('ctl.online') : t('ctl.offline')}</span>
    </div>
  )
}

/** Where the notices start when the page does not say (`--live-toast-top`): under the header of the page, so its title and its buttons stay free. */
function underTheHeader(): number {
  const head = document.querySelector('.ds-pagehead') ?? document.querySelector('.ds-shellbar, .ds-sitehead, .ds-topbar')
  const bottom = head ? Math.round(head.getBoundingClientRect().bottom) : 0
  // a header scrolled out of view frees the top of the screen; a very tall one never pushes the notices past the upper third
  return Math.max(12, Math.min(bottom + 8, Math.round(window.innerHeight * 0.34)))
}

export function LiveBar({ role, subject, initialSeq }: { role: string; subject?: string; initialSeq?: number }) {
  const { toasts, conn, dismiss } = useLive(role, subject, initialSeq)
  const { lang } = useT()
  const box = useRef<HTMLDivElement>(null)
  const shown = toasts.length
  useLayoutEffect(() => {
    if (shown > 0) box.current?.style.setProperty('--live-toast-auto', `${underTheHeader()}px`)
  }, [shown])
  return (
    <>
      <FreshnessPill conn={conn} />
      {/* a page with a header of its own that must stay free (Event Control) says where the notices start, through `--live-toast-top`; on every other page they start under its header */}
      <div ref={box} aria-live="polite" data-testid="live-toasts" style={{ top: 'var(--live-toast-top, var(--live-toast-auto, 0.75rem))' }} className="ds-toasts pointer-events-none fixed left-1/2 z-[60] grid w-[min(92vw,24rem)] -translate-x-1/2 grid-cols-[minmax(0,1fr)] gap-1.5">
        {toasts.map((n, i) => {
          // several at once (an order that moves three things): the newest is whole, the ones before it fold to their title, so the pile stays one card tall
          const folded = i < toasts.length - 1
          return (
            <Link
              key={n.seq}
              href={n.href}
              onClick={() => dismiss(n.seq)}
              className="ds-toast pointer-events-auto block"
              data-folded={folded ? '' : undefined}
              data-testid="live-toast"
            >
              <span className="ds-body ds-toast-meta flex items-baseline justify-between gap-3">
                <span>Orbit Nibiru</span>
                <span>{clockLabel(n.at)}</span>
              </span>
              <span className="ds-title ds-toast-title mt-0.5 block">{tr(lang, n.title)}</span>
              <span className="ds-subtitle ds-toast-detail line-clamp-2">{trScenario(lang, tr(lang, n.detail))}</span>
            </Link>
          )
        })}
      </div>
    </>
  )
}
