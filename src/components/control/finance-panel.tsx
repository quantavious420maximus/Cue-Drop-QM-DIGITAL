'use client'

import { useEffect, useState } from 'react'
import { formatLei } from '../../domain/financiar/money'
import type { FinPanel } from '../../domain/financiar/panel'
import { fetchFinPanel } from '../../lib/control-client'
import { useT } from '../../lib/i18n/client'
import { formatMoney } from '../../lib/i18n/lang'
import { tr } from '../../lib/i18n/glossary-control'

const pct = (n: number): string => `${Math.round(n * 100)}%`

/** One collapsible section: closed at first, so the drawer stays as tall as it was; the summary already says how much is inside. */
function Section({ title, count, note, children }: { title: string; count: number; note?: string; children: React.ReactNode }) {
  return (
    <details className="fin-section rounded-ctl border border-edge bg-canvas">
      <summary className="flex cursor-pointer items-baseline justify-between gap-2 px-3 py-2">
        <span className="ds-title">{title}</span>
        <span className="ds-body">{note ?? count}</span>
      </summary>
      <div className="grid gap-1.5 border-t border-line px-3 py-2 text-footnote">{children}</div>
    </details>
  )
}

/**
 * „Firme și contracte”, „Facturi restante” and „Stoc” of a place or a zone, three collapsible sections under the numbers of the panel.
 * The server cuts them to the session: a session that owns no department sees no accounts at all, only the stock of its places.
 * All the amounts are demo values.
 */
export function FinancePanel({ id, level }: { id: string; level: 'place' | 'zone' }) {
  const { t, lang } = useT()
  const money = (minor: number): string => (lang === 'ro' ? formatLei(minor) : formatMoney(lang, minor))
  const [panel, setPanel] = useState<FinPanel | null | undefined>(undefined)
  const key = `${level}:${id}`
  const [asked, setAsked] = useState(key)
  if (asked !== key) {
    setAsked(key)
    setPanel(undefined)
  }
  useEffect(() => {
    let alive = true
    const load = () => void fetchFinPanel(id, level).then((p) => alive && setPanel(p))
    load()
    const t = setInterval(() => document.visibilityState === 'visible' && load(), 15_000)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [id, level])
  if (!panel) return panel === undefined ? <div className="org-skeleton" aria-busy="true" /> : null
  const lowTotal = panel.stock.reduce((n, s) => n + s.low, 0)
  if (!panel.accounts && panel.stock.length === 0) return null
  return (
    <section className="grid gap-1.5" aria-label={t('ctl.fin.aria')} data-testid="fin-panel">
      <p className="ds-body">{t('ctl.fin.demo')}</p>
      {panel.accounts && (
        <>
          <Section title={t('ctl.fin.firms')} count={panel.contracts.length} note={t('ctl.fin.firmsNote', { f: panel.firms.length, c: panel.contracts.length })}>
            {panel.contracts.length === 0 && <p className="text-ink-3">{t('ctl.fin.noContract')}</p>}
            {panel.firms.map((f) => (
              <p key={f.id}>
                <span className="font-medium">{f.name}</span> <span className="text-ink-3">({tr(lang, f.kind)}, {f.contracts} {f.contracts === 1 ? t('ctl.fin.contract1') : t('ctl.fin.contracts')}, {t('ctl.fin.contact', { who: f.contact })})</span>
              </p>
            ))}
            {panel.contracts.map((c) => (
              <p key={c.id} className="border-t border-line pt-1">
                {c.subject} <span className="text-ink-3">· {c.firm} · {tr(lang, c.status)} · {money(c.value)} · {t('ctl.fin.until', { end: c.end })}</span>
              </p>
            ))}
          </Section>
          <Section title={t('ctl.fin.overdue')} count={panel.overdue.length} note={panel.overdue.length === 0 ? t('ctl.fin.none') : `${panel.overdue.length}, ${money(panel.totals.overdue_amount)}`}>
            {panel.overdue.length === 0 && <p className="text-ink-3">{t('ctl.fin.noOverdue')}</p>}
            {panel.overdue.map((o) => (
              <p key={o.id}>
                <span className="font-medium">{o.number}</span> {o.firm} <span className="text-ink-3">· {money(o.amount)} · {t('ctl.fin.due', { due: o.due, d: o.days_late, days: o.days_late === 1 ? t('ctl.fin.day1') : t('ctl.fin.days') })}{o.incoming ? ` · ${t('ctl.fin.incoming')}` : ''}</span>
              </p>
            ))}
          </Section>
        </>
      )}
      <Section title={t('ctl.fin.stock')} count={panel.stock.length} note={panel.stock.length === 0 ? t('ctl.fin.noStock') : `${panel.stock.length} ${panel.stock.length === 1 ? t('ctl.fin.place1') : t('ctl.fin.places')}${lowTotal > 0 ? `, ${t('ctl.fin.low', { n: lowTotal })}` : ''}`}>
        {panel.stock.length === 0 && <p className="text-ink-3">{t('ctl.fin.noStockMine')}</p>}
        {panel.stock.map((s) => (
          <div key={s.work_point_id} className="grid gap-0.5">
            <p><span className="font-medium">{s.name}</span> <span className="text-ink-3">· {t('ctl.fin.level', { p: pct(s.level), n: s.products })}{s.open_requests > 0 ? ` · ${t('ctl.fin.requests', { n: s.open_requests })}` : ''}</span></p>
            {s.low_products.length > 0 ? (
              <p className="text-warn-ink">{t('ctl.fin.below', { list: s.low_products.map((p) => t('ctl.fin.product', { name: p.name, qty: p.qty, unit: p.unit, threshold: p.threshold })).join(', ') })}</p>
            ) : (
              <p className="text-ink-3">{t('ctl.fin.allFine')}</p>
            )}
            <p className="text-ink-3">{t('ctl.fin.units', { units: s.units })}</p>
          </div>
        ))}
      </Section>
    </section>
  )
}
