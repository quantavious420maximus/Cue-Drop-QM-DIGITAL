'use client'

import { useRef, useState, useTransition } from 'react'
import { readCodeAction, type GateResult } from '../../app/consola/poarta/actions'
import { useT } from '../../lib/i18n/client'
import { refusalKey } from '../../lib/i18n/dict/acreditari'
import { formatTime } from '../../lib/i18n/lang'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import { field } from '../ui/field'

interface Props {
  gates: { id: string; name: string }[]
  zones: { id: string; name: string }[]
}

const KEEP = 8

/** The gate reader: one code, one gate, one zone, one direction. The answer is a card that says „permis” or the reason, and the last reads of this session stay under it. */
export function GateReader({ gates, zones }: Props) {
  const { t, lang } = useT()
  const [pending, start] = useTransition()
  const [code, setCode] = useState('')
  const [gate, setGate] = useState(gates[0]?.id ?? '')
  const [zone, setZone] = useState('perimetru')
  const [dir, setDir] = useState<'in' | 'out'>('in')
  const [last, setLast] = useState<GateResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [recent, setRecent] = useState<GateResult[]>([])
  const input = useRef<HTMLInputElement>(null)

  const submit = () =>
    start(async () => {
      const r = await readCodeAction({ code, gate, zone, dir })
      if (!r.ok) {
        setError(t(refusalKey('UNKNOWN')))
        return
      }
      setError(null)
      setLast(r.result)
      setRecent((list) => [r.result, ...list].slice(0, KEEP))
      setCode('')
      input.current?.focus()
    })

  const line = (r: GateResult): string => {
    if (!r.allowed) return t('acr.gate.no')
    const type = r.type ? t(`acr.type.${r.type}`) : ''
    if (r.kind === 'ticket') return t(r.dir === 'in' ? 'acr.gate.ok.ticket.in' : 'acr.gate.ok.ticket.out', { zone: r.zone })
    return t(r.dir === 'in' ? 'acr.gate.ok.staff.in' : 'acr.gate.ok.staff.out', { type, zone: r.zone })
  }

  return (
    <div className="grid gap-4" data-testid="gate-reader">
      <form
        className="tb-reader"
        onSubmit={(e) => {
          e.preventDefault()
          if (code.trim() !== '') submit()
        }}
      >
        <div className="tb-reader-code">
          <span className="tb-reader-mark" aria-hidden="true">QR</span>
          <label className="grid gap-1">
            <span className="ds-subtitle">{t('acr.gate.code')}</span>
            <input ref={input} value={code} onChange={(e) => setCode(e.target.value)} placeholder={t('acr.gate.code.ph')} className={`${field} w-full`} maxLength={80} autoComplete="off" autoCapitalize="characters" spellCheck={false} data-testid="gate-code" autoFocus />
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="grid gap-1">
            <span className="ds-subtitle">{t('acr.gate.gate')}</span>
            <select value={gate} onChange={(e) => setGate(e.target.value)} className={field} data-testid="gate-gate">
              {gates.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1">
            <span className="ds-subtitle">{t('acr.gate.zone')}</span>
            <select value={zone} onChange={(e) => setZone(e.target.value)} className={field} data-testid="gate-zone">
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1">
            <span className="ds-subtitle">{t('acr.gate.dir')}</span>
            <select value={dir} onChange={(e) => setDir(e.target.value === 'out' ? 'out' : 'in')} className={field} data-testid="gate-dir">
              <option value="in">{t('acr.gate.in')}</option>
              <option value="out">{t('acr.gate.out')}</option>
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={pending || code.trim() === ''} data-testid="gate-go" aria-describedby={code.trim() === '' ? 'gate-go-why' : undefined}>
            {pending ? t('acr.gate.busy') : t('acr.gate.go')}
          </Button>
          {code.trim() === '' && <span id="gate-go-why" className="ds-subtitle">{t('acr.gate.go.why')}</span>}
        </div>
      </form>

      {error && (
        <p role="alert" className="text-scarlet-ink">
          {error}
        </p>
      )}

      {last && (
        <div role="status" aria-live="polite" className="tb-result" data-testid="gate-result" data-allowed={last.allowed ? 'yes' : 'no'}>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={last.allowed ? 'success' : 'error'}>{last.allowed ? t('acr.gate.ok') : t('acr.gate.no')}</Badge>
            <span className="ds-title" data-testid="gate-line">
              {last.allowed ? line(last) : t(refusalKey(last.reason ?? 'UNKNOWN_CODE', last.kind))}
            </span>
          </div>
          {last.source === 'frontrow' && <div><Badge tone="accent" data-testid="gate-frontrow-tag">{t('acr.frontrow.tag')}</Badge></div>}
          {last.person && <p className="ds-body" data-testid="gate-who">{last.source === 'frontrow' ? t('acr.gate.who.frontrow', { name: last.person.name }) : t('acr.gate.who', { name: last.person.name, post: last.person.post })}</p>}
          {last.source === 'frontrow' && <p className="ds-subtitle">{t('acr.gate.frontrow')}</p>}
          <p className="ds-subtitle">
            {last.gate} · {last.zone}
          </p>
          {last.sent !== null && <p className="ds-subtitle">{last.sent ? t(last.kind === 'staff' ? 'acr.gate.sent.staff' : 'acr.gate.sent.ticket') : t('acr.gate.notsent')}</p>}
        </div>
      )}

      <section aria-label={t('acr.gate.recent')} className="grid gap-2 border-t border-edge pt-4">
        <h2 className="ds-title">{t('acr.gate.recent')}</h2>
        {recent.length === 0 ? (
          <p className="ds-body">{t('acr.gate.none')}</p>
        ) : (
          <ul className="grid gap-2 text-sm" data-testid="gate-recent">
            {recent.map((r, i) => (
              <li key={`${r.at}-${i}`} className="flex flex-wrap items-center gap-2">
                <Badge tone={r.allowed ? 'success' : 'error'}>{r.allowed ? t('acr.gate.ok') : t('acr.gate.no')}</Badge>
                <span>{r.allowed ? line(r) : t(refusalKey(r.reason ?? 'UNKNOWN_CODE', r.kind))}</span>
                {r.source === 'frontrow' && <Badge tone="accent">{t('acr.frontrow.tag')}</Badge>}
                <span className="ds-subtitle">{formatTime(lang, r.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="tb-quiet">{t('acr.gate.ticketNote')}</p>
    </div>
  )
}
