'use client'

import { useEffect, useRef, useState } from 'react'
import type { DispatchRow } from '../../domain/teren/dispatch'
import { sendProposalTo, settleDispatch } from '../../lib/teren-client'
import { Badge, type BadgeTone } from '../ds/badge'
import { Button } from '../ds/button'
import { useT } from '../../lib/i18n/client'
import { tr } from '../../lib/i18n/glossary-control'

/** Never scarlet: a refusal or a silence is for the desk to handle, not an emergency of its own. */
const TONE: Record<DispatchRow['state'], BadgeTone> = { cerut: 'neutral', primit: 'brand', pe_drum: 'brand', ajuns: 'ok', refuzat: 'warn', fara_raspuns: 'warn', incheiat: 'neutral' }

/** One person's state as a small chip; „simulat” where the answer came from the clock, not from a phone. */
export function DispatchChip({ row }: { row: DispatchRow }) {
  const { t, lang } = useT()
  return (
    <Badge tone={TONE[row.state]} data-testid="dispatch-chip" data-state={row.state} title={row.reason ? tr(lang, row.reason) : undefined}>
      {t(`ctl.disp.${row.state}`)}{row.simulated ? ` ${t('ctl.disp.simulated')}` : ''}
    </Badge>
  )
}

/**
 * The people asked to go to a place, each with the chip of their state, and, for one who refused or did not answer, the next nearest free
 * person as a proposal with one tap to send. Nothing is sent by itself. A request that sat unanswered is told to the server once, by this
 * component (an event), never by the poll.
 */
export function DispatchList({ rows, frozen = false, onChanged }: { rows: DispatchRow[]; frozen?: boolean; onChanged(): void }) {
  const { t, lang } = useT()
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const told = useRef(new Set<string>())
  useEffect(() => {
    const fresh = rows.filter((r) => r.state === 'fara_raspuns' && !told.current.has(r.id))
    if (fresh.length === 0 || frozen) return
    for (const r of fresh) told.current.add(r.id)
    void settleDispatch().then(onChanged)
  }, [rows, frozen, onChanged])
  if (rows.length === 0) return null
  const send = async (id: string) => {
    setBusy(id)
    const r = await sendProposalTo(id)
    setBusy(null)
    setError(r.error)
    onChanged()
  }
  return (
    <ul className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-2 border-t border-line pt-3" aria-label={t('ctl.disp.aria')} data-testid="dispatch-list">
      {rows.map((r) => (
        <li key={r.id} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1">
          <div className="flex items-center justify-between gap-2">
            <span className="ds-body min-w-0 truncate"><span className="ds-title">{r.holder}</span> · {r.title}</span>
            <DispatchChip row={r} />
          </div>
          {r.reason && <p className="ds-body">{tr(lang, r.reason)}{r.text ? `: ${r.text}` : ''}</p>}
          {r.escalated && <p className="ds-body">{t('ctl.disp.escalated')}</p>}
          {r.proposal && (
            <div className="rounded-ctl border border-edge bg-canvas px-3 py-2" data-testid="dispatch-proposal">
              <p className="ds-body">{t('ctl.disp.next')} <span className="ds-title">{r.proposal.holder}, {r.proposal.title}</span>, {t('ctl.disp.nextFrom', { from: r.proposal.from, s: r.proposal.walk_seconds })}</p>
              <Button size="sm" className="mt-1" disabled={frozen || busy === r.id} onClick={() => void send(r.id)} data-testid="dispatch-propose-send">{busy === r.id ? t('ctl.sending') : t('ctl.disp.sendHim')}</Button>
            </div>
          )}
        </li>
      ))}
      {error && <li role="alert" className="text-xs text-scarlet-ink">{error}</li>}
    </ul>
  )
}
